import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { authenticate, requestPasswordReset } from "@/server/services/accounts";
import { createCourse } from "@/server/services/courses";
import { getGettingStarted } from "@/server/services/home";
import { enroll, makeUser, resetDb, setupCourse } from "./helpers";

beforeEach(resetDb);

describe("getting into Uniflow (#208)", () => {
  it("sends an invited account a new invite worded for it, and says nothing about unknown ones", async () => {
    const u = await makeUser("Ivy");
    await db.user.update({ where: { id: u.id }, data: { status: "INVITED" } });
    await requestPasswordReset(u.email, { ip: "10.0.0.1", purpose: "invite" });
    await expect(requestPasswordReset("nobody@test.edu", { ip: "10.0.0.1", purpose: "invite" })).resolves.toBeUndefined();
    const mail = await db.emailOutbox.findFirstOrThrow({ where: { to: u.email } });
    expect(mail.subject).toBe("You're invited to Uniflow");
    expect(JSON.stringify(mail)).toContain("Here is a new link to set up your account.");
    expect(await db.emailOutbox.count({ where: { to: "nobody@test.edu" } })).toBe(0);
    expect(await db.authToken.count({ where: { userId: u.id, type: "INVITE", usedAt: null } })).toBe(1);
  });

  it("tells someone who can't sign in to use their invite first, without saying whether the account exists", async () => {
    await expect(authenticate("nobody@test.edu", "whatever123")).rejects.toThrow(/Incorrect email or password\. New to Uniflow\?/);
  });

  it("shows new staff the four steps until students can book, then nothing", async () => {
    const ta = await makeUser("Tara TA");
    let steps = await getGettingStarted(ta, { canCreateCourse: true });
    expect(steps?.map((s) => s.done)).toEqual([false, false, false, false]);

    const course = await createCourse(ta, { code: "CS1", title: "One", term: "Fall", timezone: "UTC" });
    steps = await getGettingStarted(ta, { canCreateCourse: true });
    expect(steps?.map((s) => s.done)).toEqual([true, false, false, false]);
    expect(steps?.[1].href).toBe(`/courses/${course.id}/manage`);

    const { course: c2 } = await setupCourse(ta);
    steps = await getGettingStarted(ta, { canCreateCourse: true });
    expect(steps?.map((s) => s.done)).toEqual([true, true, true, false]);
    expect(steps?.[3].href).toBe(`/courses/${c2.id}/manage/roster`);

    await enroll(c2.id, [await makeUser("Ann")]);
    expect(await getGettingStarted(ta, { canCreateCourse: true })).toBeNull();
  });

  it("shows nothing to students", async () => {
    const ann = await makeUser("Ann");
    expect(await getGettingStarted(ann, { canCreateCourse: false })).toBeNull();
  });
});
