import { describe, expect, it } from "vitest";
import { adminSeesAuditDetails } from "@/domain/audit";

describe("adminSeesAuditDetails", () => {
  it("shows details of the service's own areas", () => {
    for (const a of ["user.invite", "user.update", "course.create", "course.assign_staff", "email.retry"]) expect(adminSeesAuditDetails(a)).toBe(true);
  });

  it("hides course content: marks, attendance, bookings, rosters, slots", () => {
    for (const a of ["evaluation.write", "evaluation.submit", "evaluation.withdraw", "booking.attendance", "booking.staff_cancel", "roster.import", "enrollment.remove", "slot.cancel", "assignment.update", "request.resolve"])
      expect(adminSeesAuditDetails(a)).toBe(false);
  });
});
