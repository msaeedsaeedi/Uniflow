import { expect, test } from "@playwright/test";
import { adminCreateCourseFor, login, open } from "./helpers";

test("an admin sees where each TA is, with a follow-up as a Gmail draft", async ({ browser }) => {
  const admin = await login(browser, "admin@e2e.test");
  await open(admin, "/admin/pipeline");
  const row = admin.getByRole("row").filter({ hasText: "ta@e2e.test" });
  await expect(row).toBeVisible();
  await expect(admin.getByRole("row").filter({ hasText: "admin@e2e.test" })).toHaveCount(0);

  const email = row.getByRole("link", { name: /Email Tina TA/ });
  const href = new URL((await email.getAttribute("href"))!);
  expect(href.host).toBe("mail.google.com");
  expect(href.searchParams.get("to")).toBe("ta@e2e.test");
  expect(href.searchParams.get("body")).toMatch(/^Hi Tina,[\s\S]*Ada Admin$/);

  await expect(email).toHaveAttribute("target", "_blank");
});

test("an admin sets a course up but can't open its pages (ADR-040)", async ({ browser }) => {
  const admin = await login(browser, "admin@e2e.test");
  const courseId = await adminCreateCourseFor(admin, "OPS100", "prof@e2e.test");
  await open(admin, `/courses/${courseId}/manage/roster`);
  await expect(admin.getByText(/could not be found|not found/i).first()).toBeVisible();
  await expect(admin.getByRole("link", { name: "Held marks" })).toHaveCount(0);
});
