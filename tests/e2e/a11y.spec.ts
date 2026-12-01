import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { createCourse, login, open } from "./helpers";

/*
 * Accessibility checks with axe (#214, part of #98): the design system catalogue and the pages
 * built on it, in both schemes, on desktop and on a 360 px phone. Serious and critical
 * violations fail the run; lesser ones are left to review.
 */

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectAccessible(page: Page, what: string) {
  // Settled first: reduced motion, so nothing is mid-animation when contrast is measured.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const blocking = violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`);
  expect(blocking, `${what}: serious or critical accessibility problems`).toEqual([]);
}

for (const scheme of ["light", "dark"] as const) {
  test(`the design system catalogue is accessible (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page, "/dev/ui");
    await expectAccessible(page, `/dev/ui ${scheme}`);
  });

  test(`Home and the shell are accessible for staff and students (${scheme})`, async ({ browser }) => {
    const ta = await login(browser, "ta@e2e.test");
    await ta.emulateMedia({ colorScheme: scheme });
    await createCourse(ta, `A11Y${scheme === "light" ? "L" : "D"}`);
    await open(ta, "/dashboard");
    await expect(ta.getByRole("heading", { name: /^Hi, / })).toBeVisible();
    await expectAccessible(ta, `staff Home ${scheme}`);

    // The account menu, open.
    await ta.getByRole("button", { name: "Account menu" }).click();
    await expect(ta.getByRole("link", { name: "Account" })).toBeVisible();
    await expectAccessible(ta, `account menu ${scheme}`);

    const student = await login(browser, "ria@e2e.test");
    await student.emulateMedia({ colorScheme: scheme });
    await open(student, "/dashboard");
    await expectAccessible(student, `student Home ${scheme}`);
  });
}

test("the shell works by keyboard and on a 360 px phone", async ({ browser }) => {
  const ta = await login(browser, "ta@e2e.test");
  await open(ta, "/dashboard");
  // The first Tab reaches the skip link, and it moves focus to the content.
  await ta.keyboard.press("Tab");
  await expect(ta.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await ta.keyboard.press("Enter");
  await expect(ta.locator("main#main")).toBeFocused();

  await ta.setViewportSize({ width: 360, height: 760 });
  await open(ta, "/dashboard");
  expect(await ta.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await expectAccessible(ta, "phone Home");
  await ta.getByRole("button", { name: "More" }).click();
  await expect(ta.getByRole("button", { name: "Sign out" })).toBeVisible();
  await expectAccessible(ta, "phone More sheet");
  // Escape closes the sheet (a native popover).
  await ta.keyboard.press("Escape");
  await expect(ta.getByRole("button", { name: "Sign out" })).toBeHidden();
});
