import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { bookSlot, markAttendance } from "@/server/services/bookings";
import { createCourse } from "@/server/services/courses";
import { getOrCreateEvaluation, saveEvaluation, submitEvaluations } from "@/server/services/evaluations";
import { adminPipeline, adminRecordOutreach } from "@/server/services/pipeline";
import { enroll, inHours, makeUser, resetDb, setupCourse } from "./helpers";

beforeEach(resetDb);

const stageOf = async (admin: Awaited<ReturnType<typeof makeUser>>, id: string) => (await adminPipeline(admin)).rows.find((r) => r.id === id);

describe("admin pipeline", () => {
  it("is for admins only", async () => {
    const ta = await makeUser("Tara TA");
    await expect(adminPipeline(ta)).rejects.toThrow("Admins only.");
  });

  it("follows a TA from invite to marks submitted, and leaves students and admins out", async () => {
    const admin = await makeUser("Ada Admin", { isAdmin: true });
    const invited = await makeUser("Ivy Invited");
    await db.user.update({ where: { id: invited.id }, data: { status: "INVITED" } });
    const fresh = await makeUser("Sam Signedin");
    const withCourse = await makeUser("Cora Course");
    await createCourse(withCourse, { code: "CS1", title: "One", term: "Fall", timezone: "UTC" });
    const ta = await makeUser("Tara TA");
    const ann = await makeUser("Ann");
    const { course, slots } = await setupCourse(ta);
    await enroll(course.id, [ann]);

    let p = await adminPipeline(admin);
    const ids = p.rows.map((r) => r.id);
    expect(ids).not.toContain(admin.id);
    expect(ids).not.toContain(ann.id);
    expect(p.rows.find((r) => r.id === invited.id)?.stage).toBe("INVITED");
    expect(p.rows.find((r) => r.id === fresh.id)?.stage).toBe("SIGNED_IN");
    expect(p.rows.find((r) => r.id === withCourse.id)).toMatchObject({ stage: "COURSE", role: "TA", courses: 1, students: 0 });
    expect(p.rows.find((r) => r.id === ta.id)).toMatchObject({ stage: "SLOTS_OPEN", students: 1, bookings: 0 });
    expect(p.counts.SLOTS_OPEN).toBe(1);

    const booking = await bookSlot(ann, slots[0].id);
    expect((await stageOf(admin, ta.id))).toMatchObject({ stage: "BOOKED", bookings: 1 });

    await markAttendance(ta, booking!.id, "COMPLETED", inHours(1, slots[0].startsAt));
    expect((await stageOf(admin, ta.id))?.stage).toBe("DEMOS_RUN");

    const ev = await getOrCreateEvaluation(ta, booking!.assignmentId, ann.id);
    await saveEvaluation(ta, ev.id, { scores: ev.assignment.criteria.map((c) => ({ criterionId: c.id, points: 2 })), totalMarks: null, feedback: "" });
    await submitEvaluations(ta, [ev.id]);
    p = await adminPipeline(admin);
    expect(p.rows.find((r) => r.id === ta.id)?.stage).toBe("MARKS_SUBMITTED");
    // Counts only: nothing about the student or the marks is returned.
    expect(JSON.stringify(p)).not.toContain(ann.email);
  });

  it("leaves out archived courses and disabled accounts", async () => {
    const admin = await makeUser("Ada Admin", { isAdmin: true });
    const ta = await makeUser("Tara TA");
    const { course } = await setupCourse(ta);
    await db.course.update({ where: { id: course.id }, data: { archived: true } });
    expect((await stageOf(admin, ta.id))).toMatchObject({ stage: "SIGNED_IN", courses: 0 });
    await db.user.update({ where: { id: ta.id }, data: { status: "DISABLED" } });
    expect(await stageOf(admin, ta.id)).toBeUndefined();
  });

  it("drafts the stage's follow-up and records that it was opened", async () => {
    const admin = await makeUser("Ada Admin", { isAdmin: true });
    const ta = await makeUser("Tara TA");
    await setupCourse(ta);
    const compose = new URL((await stageOf(admin, ta.id))!.compose);
    expect(compose.searchParams.get("to")).toBe(ta.email);
    expect(compose.searchParams.get("su")).toBe("Getting students to book");
    expect(compose.searchParams.get("body")).toMatch(/^Hi Tara,[\s\S]*Ada Admin$/);
    await adminRecordOutreach(admin, ta.id);
    const row = await stageOf(admin, ta.id);
    expect(row).toMatchObject({ emails: 1 });
    expect(row?.lastEmailedAt).toBeInstanceOf(Date);
    const log = await db.auditLog.findFirstOrThrow({ where: { action: "pipeline.email" } });
    expect(log).toMatchObject({ actorId: admin.id, entityType: "User", entityId: ta.id, after: { stage: "SLOTS_OPEN" } });
  });

  it("refuses people who aren't on the pipeline", async () => {
    const admin = await makeUser("Ada Admin", { isAdmin: true });
    const student = await makeUser("Ann");
    const ta = await makeUser("Tara TA");
    const { course } = await setupCourse(ta);
    await enroll(course.id, [student]);
    await expect(adminRecordOutreach(admin, student.id)).rejects.toThrow("isn't on the pipeline");
    await expect(adminRecordOutreach(ta, ta.id)).rejects.toThrow("Admins only.");
  });
});
