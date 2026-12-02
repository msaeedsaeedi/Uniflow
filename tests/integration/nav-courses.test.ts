import { beforeEach, describe, expect, it } from "vitest";
import { listNavCourses, setCourseArchived } from "@/server/services/courses";
import { enroll, makeUser, resetDb, setupCourse } from "./helpers";

beforeEach(resetDb);

describe("listNavCourses (the sidebar's courses)", () => {
  it("lists the user's active courses with whether they teach them, and nothing else", async () => {
    const ta = await makeUser("Tara TA");
    const sam = await makeUser("Sam Student");
    const outsider = await makeUser("Olly Outsider");
    const { course } = await setupCourse(ta);
    await enroll(course.id, [sam]);

    expect(await listNavCourses(ta)).toEqual([{ id: course.id, code: "CS101", title: "Intro", staff: true }]);
    expect(await listNavCourses(sam)).toEqual([{ id: course.id, code: "CS101", title: "Intro", staff: false }]);
    expect(await listNavCourses(outsider)).toEqual([]);
  });

  it("leaves archived courses out", async () => {
    const ta = await makeUser("Tara TA");
    const { course } = await setupCourse(ta);
    await setCourseArchived(ta, course.id, true);
    expect(await listNavCourses(ta)).toEqual([]);
  });
});
