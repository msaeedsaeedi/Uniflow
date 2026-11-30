import { expect, test } from "@playwright/test";
import { login, open } from "./helpers";

test("an admin sees where each TA is and opens a follow-up as a Gmail draft", async ({ browser }) => {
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

  // Opening it is recorded; the Gmail tab itself isn't loaded.
  await admin.context().route("https://mail.google.com/**", (r) => r.fulfill({ body: "ok" }));
  const [gmail] = await Promise.all([admin.waitForEvent("popup"), email.click()]);
  await gmail.close();
  await expect(async () => {
    await admin.reload();
    await expect(admin.getByRole("row").filter({ hasText: "ta@e2e.test" })).not.toContainText("Never");
  }).toPass({ timeout: 15_000 });
});
