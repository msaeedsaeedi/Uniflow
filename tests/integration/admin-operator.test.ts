import { beforeEach, describe, expect, it } from "vitest";
import { bookSlot, markAttendance } from "@/server/services/bookings";
import { getOrCreateEvaluation, saveEvaluation } from "@/server/services/evaluations";
import { adminAuditLog, adminGetUser, adminSetUserDisabled } from "@/server/services/admin";
import { enroll, inHours, makeUser, resetDb, setupCourse } from "./helpers";

beforeEach(resetDb);

/** Admins run the service and don't read academic data (#64, ADR-040). */
describe("admin as operator", () => {
  async function markedCourse() {
    const admin = await makeUser("Ada Admin", { isAdmin: true });
    const ta = await makeUser("Tara TA");
    const ann = await makeUser("Ann");
    const { course, slots } = await setupCourse(ta);
    await enroll(course.id, [ann]);
    const booking = await bookSlot(ann, slots[0].id);
    await markAttendance(ta, booking!.id, "COMPLETED", inHours(1, slots[0].startsAt));
    const ev = await getOrCreateEvaluation(ta, booking!.assignmentId, ann.id);
    await saveEvaluation(ta, ev.id, { scores: ev.assignment.criteria.map((c) => ({ criterionId: c.id, points: 3 })), totalMarks: null, feedback: "Secret feedback" });
    return { admin, ta, ann };
  }

  it("sees who changed marks and attendance in the audit log, but not the scores or feedback", async () => {
    const { admin, ta } = await markedCourse();
    const { entries } = await adminAuditLog(admin);
    const marks = entries.find((e) => e.action === "evaluation.write")!;
    expect(marks).toMatchObject({ actorId: ta.id, before: null, after: null });
    expect(entries.find((e) => e.action === "booking.attendance")).toMatchObject({ before: null, after: null });
    expect(JSON.stringify(entries)).not.toContain("Secret feedback");
  });

  it("keeps the details of the service's own actions", async () => {
    const { admin, ta } = await markedCourse();
    await adminSetUserDisabled(admin, ta.id, true);
    const { entries } = await adminAuditLog(admin);
    expect(entries.find((e) => e.action === "user.disable")?.after).toBeTruthy();
  });

  it("sees a person's upcoming bookings only as a count, and their history without mark details", async () => {
    const { admin, ta, ann } = await markedCourse();
    const student = await adminGetUser(admin, ann.id);
    expect(student).not.toHaveProperty("bookings");
    expect(typeof student.upcomingBookings).toBe("number");
    const staff = await adminGetUser(admin, ta.id);
    expect(staff.actions.find((e) => e.action === "evaluation.write")).toMatchObject({ before: null, after: null });
    expect(JSON.stringify(staff)).not.toContain("Secret feedback");
  });
});
