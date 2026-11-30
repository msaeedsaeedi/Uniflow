import { DomainError } from "@/domain/result";
import { daysSince, gmailComposeUrl, outreachEmail, PIPELINE_STAGES, pipelineStage, type PipelineStage } from "@/domain/pipeline";
import { db } from "@/server/db";
import { appUrl } from "@/server/app-url";
import { assertAdmin, STAFF, type Actor } from "./access";
import { audit } from "./audit";

/** Recorded when an admin opens a follow-up email from the Pipeline page. */
export const OUTREACH_ACTION = "pipeline.email";

const min = (dates: (Date | null | undefined)[]) =>
  dates.reduce<Date | null>((m, d) => (d && (!m || d < m) ? d : m), null);

/**
 * The admin Pipeline (#66): every TA and instructor (and every invited account
 * not in any course yet, who can only be prospective staff), with how far they
 * have got and when they were last emailed from here. Students are only counted,
 * never named; no marks, bookings or feedback are read beyond counts and dates.
 */
export async function adminPipeline(actor: Actor, now = new Date()) {
  assertAdmin(actor);
  const users = await db.user.findMany({
    where: {
      isAdmin: false,
      platformAccess: false,
      status: { not: "DISABLED" },
      OR: [{ enrollments: { some: { role: { in: STAFF } } } }, { enrollments: { none: {} } }],
    },
    select: {
      id: true,
      name: true,
      email: true,
      status: true,
      createdAt: true,
      enrollments: { where: { role: { in: STAFF }, course: { archived: false } }, select: { courseId: true, role: true, createdAt: true } },
      tokens: { where: { type: "INVITE", usedAt: { not: null } }, select: { usedAt: true }, orderBy: { usedAt: "asc" }, take: 1 },
    },
    orderBy: { createdAt: "asc" },
  });
  const ids = users.map((u) => u.id);
  const courseIds = [...new Set(users.flatMap((u) => u.enrollments.map((e) => e.courseId)))];

  const assignments = await db.assignment.findMany({ where: { courseId: { in: courseIds } }, select: { id: true, courseId: true, createdAt: true } });
  const assignmentIds = assignments.map((a) => a.id);
  const [slots, bookings, attended, marked, students, sessions, emailed] = await Promise.all([
    db.slot.groupBy({ by: ["assignmentId"], where: { assignmentId: { in: assignmentIds }, status: "PUBLISHED" }, _min: { createdAt: true } }),
    db.booking.groupBy({ by: ["assignmentId"], where: { assignmentId: { in: assignmentIds }, status: { not: "CANCELLED" } }, _min: { createdAt: true }, _count: true }),
    db.booking.groupBy({ by: ["assignmentId"], where: { assignmentId: { in: assignmentIds }, status: { in: ["COMPLETED", "NO_SHOW"] } }, _min: { updatedAt: true } }),
    db.evaluation.groupBy({ by: ["assignmentId"], where: { assignmentId: { in: assignmentIds }, submittedAt: { not: null } }, _min: { submittedAt: true } }),
    db.enrollment.groupBy({ by: ["courseId"], where: { courseId: { in: courseIds }, role: "STUDENT" }, _count: true }),
    db.session.groupBy({ by: ["userId"], where: { userId: { in: ids } }, _max: { createdAt: true } }),
    db.auditLog.groupBy({ by: ["entityId"], where: { action: OUTREACH_ACTION, entityType: "User", entityId: { in: ids } }, _max: { createdAt: true }, _count: true }),
  ]);

  // Per course: when each step first happened, and the counts.
  const byAssignment = <T extends { assignmentId: string }>(rows: T[]) => new Map(rows.map((r) => [r.assignmentId, r]));
  const slotAt = byAssignment(slots), bookingAt = byAssignment(bookings), attendedAt = byAssignment(attended), markedAt = byAssignment(marked);
  const course = new Map<string, { assignment: Date | null; slotsOpen: Date | null; booked: Date | null; demosRun: Date | null; marksSubmitted: Date | null; bookings: number }>();
  for (const id of courseIds) {
    const own = assignments.filter((a) => a.courseId === id);
    course.set(id, {
      assignment: min(own.map((a) => a.createdAt)),
      slotsOpen: min(own.map((a) => slotAt.get(a.id)?._min.createdAt)),
      booked: min(own.map((a) => bookingAt.get(a.id)?._min.createdAt)),
      demosRun: min(own.map((a) => attendedAt.get(a.id)?._min.updatedAt)),
      marksSubmitted: min(own.map((a) => markedAt.get(a.id)?._min.submittedAt)),
      bookings: own.reduce((n, a) => n + (bookingAt.get(a.id)?._count ?? 0), 0),
    });
  }
  const studentCount = new Map(students.map((s) => [s.courseId, s._count]));
  const lastSignIn = new Map(sessions.map((s) => [s.userId, s._max.createdAt]));
  const lastEmail = new Map(emailed.map((e) => [e.entityId, { at: e._max.createdAt, count: e._count }]));

  const rows = users.map((u) => {
    const mine = u.enrollments.map((e) => course.get(e.courseId)!);
    const signedIn = u.status === "INVITED" ? null : (u.tokens[0]?.usedAt ?? u.createdAt);
    const { stage, since } = pipelineStage({
      invitedAt: u.createdAt,
      signedIn,
      course: min(u.enrollments.map((e) => e.createdAt)),
      assignment: min(mine.map((c) => c.assignment)),
      slotsOpen: min(mine.map((c) => c.slotsOpen)),
      booked: min(mine.map((c) => c.booked)),
      demosRun: min(mine.map((c) => c.demosRun)),
      marksSubmitted: min(mine.map((c) => c.marksSubmitted)),
    });
    const roles = new Set(u.enrollments.map((e) => e.role));
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: roles.has("INSTRUCTOR") ? ("Instructor" as const) : roles.has("TA") ? ("TA" as const) : null,
      stage,
      since,
      days: daysSince(since, now),
      lastSignIn: lastSignIn.get(u.id) ?? null,
      courses: u.enrollments.length,
      students: u.enrollments.reduce((n, e) => n + (studentCount.get(e.courseId) ?? 0), 0),
      bookings: mine.reduce((n, c) => n + c.bookings, 0),
      lastEmailedAt: lastEmail.get(u.id)?.at ?? null,
      emails: lastEmail.get(u.id)?.count ?? 0,
      /** A Gmail draft of the follow-up for their stage. */
      compose: "",
    };
  });
  // Longest in their stage first: the follow-up list.
  const app = appUrl();
  for (const r of rows) r.compose = gmailComposeUrl(r.email, outreachEmail(r.stage, { name: r.name, sender: actor.name, appUrl: app }));
  rows.sort((a, b) => b.days - a.days || a.name.localeCompare(b.name));
  const counts = Object.fromEntries(PIPELINE_STAGES.map((s) => [s, rows.filter((r) => r.stage === s).length])) as Record<PipelineStage, number>;
  return { rows, counts };
}

/**
 * Records that the admin opened someone's follow-up email (the page shows when
 * they were last emailed). The email itself is sent from the admin's own
 * mailbox; Uniflow never sends it.
 */
export async function adminRecordOutreach(actor: Actor, userId: string, now = new Date()) {
  assertAdmin(actor);
  const row = (await adminPipeline(actor, now)).rows.find((r) => r.id === userId);
  if (!row) throw new DomainError("That person isn't on the pipeline.", "NOT_FOUND");
  await db.$transaction(async (tx) => {
    await audit(tx, actor, { action: OUTREACH_ACTION, entityType: "User", entityId: row.id, after: { stage: row.stage } });
  });
}
