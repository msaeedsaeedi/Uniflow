import { describe, expect, it } from "vitest";
import { gettingStarted } from "@/domain/getting-started";

const none = { courseId: null, assignmentId: null, hasPublishedSlots: false, hasStudents: false };

describe("gettingStarted", () => {
  it("starts with creating a course, everything pointing there", () => {
    const steps = gettingStarted(none)!;
    expect(steps.map((s) => s.key)).toEqual(["course", "assignment", "slots", "students"]);
    expect(steps.every((s) => !s.done)).toBe(true);
    expect(steps[0].href).toBe("/courses/new");
  });

  it("ticks off each step and links to where the next one is done", () => {
    const steps = gettingStarted({ ...none, courseId: "c1", assignmentId: "a1" })!;
    expect(steps.map((s) => s.done)).toEqual([true, true, false, false]);
    expect(steps[2].href).toBe("/courses/c1/manage/assignments/a1");
    expect(steps[3].href).toBe("/courses/c1/manage/roster");
  });

  it("disappears once all four are done", () => {
    expect(gettingStarted({ courseId: "c1", assignmentId: "a1", hasPublishedSlots: true, hasStudents: true })).toBeNull();
  });
});
