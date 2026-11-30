import { expect, test } from "@playwright/test";
import { login, open } from "./helpers";

test("someone without a password learns how to get in, and can ask for a new invite", async ({ page }) => {
  await open(page, "/login");
  await expect(page.getByText("Uniflow is invite-only.")).toBeVisible();
  await page.getByLabel("Email").fill("invited@e2e.test");
  await page.getByLabel("Password").fill("anything123");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText(/New to Uniflow\? Set your password from your invite email first/)).toBeVisible();

  await page.getByRole("link", { name: "Didn't get your invite?" }).click();
  await expect(page).toHaveURL(/\/resend-invite/);
  await page.getByLabel("Email").fill("invited@e2e.test");
  await page.getByRole("button", { name: "Send a new invite" }).click();
  await expect(page.getByText(/we've sent it a new link/)).toBeVisible();
});

test("new staff see the steps to their first demos, starting with a course", async ({ browser }) => {
  const nia = await login(browser, "newta@e2e.test");
  const card = nia.locator('[data-slot="card"]').filter({ hasText: "Get started" });
  await expect(nia.getByText("0 of 4 done.")).toBeVisible();
  await expect(card.getByText("Create your course")).toBeVisible();
  await card.getByRole("link", { name: "Start" }).click();
  await expect(nia).toHaveURL(/\/courses\/new/);
});
