/**
 * Which saved page an address opens offline (#173): one rule for the service worker (what it
 * serves) and `AppLink` (what it shows as available), so the two can't disagree.
 *
 * Pages are saved by path (`/today`, `/courses/c/manage/assignments/a/mark`), and some by path
 * and day (`/today?day=2026-12-03`, #199): the days with demos the account hosts. An address
 * with a query is a saved page only if every other parameter just focuses or links somewhere
 * (`booking` picks a row of the sheet, `back` and `returnTo` set the back link). Anything else
 * (`?scope=`, `?student=`, `?reschedule=1` …) shows different content, which isn't on the
 * device: serving a saved copy under that address would show the wrong page silently.
 *
 * Add a parameter here only if the page shows the same data with or without it.
 */

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Per page (path pattern), the query parameters that don't change what it shows, and whether its day does. */
const PAGES: { path: RegExp; same: readonly string[]; byDay?: boolean }[] = [
  { path: /^\/today$/, same: [], byDay: true },
  { path: /^\/courses\/[^/]+\/manage\/today$/, same: [], byDay: true },
  { path: /^\/courses\/[^/]+\/manage\/assignments\/[^/]+\/mark$/, same: ["booking", "back"], byDay: true },
  { path: /^\/courses\/[^/]+\/manage\/assignments\/[^/]+\/evaluate\/[^/]+$/, same: ["returnTo"] },
];

/** The key a page is saved under: its path, plus its day for a day view (`/today?day=2026-12-03`). */
export function dayPageKey(path: string, day?: string): string {
  return day ? `${path}?day=${day}` : path;
}

/**
 * The saved page (its key) that this address shows, or null if it needs a page that's never
 * saved: a query parameter that changes the content, or a malformed day. Doesn't say whether
 * that page is saved.
 */
export function savedPageKey(url: URL): string | null {
  const path = url.pathname;
  const page = PAGES.find((p) => p.path.test(path));
  let day: string | undefined;
  for (const [name, value] of url.searchParams) {
    if (page?.byDay && name === "day" && day === undefined && DAY.test(value)) day = value;
    else if (!page?.same.includes(name)) return null;
  }
  return dayPageKey(path, day);
}

/**
 * Where a staff member's links into a course go offline when the page they point at isn't
 * saved (`AppLink`'s `offlineFallback`, #175): the course's Today page, or for an instructor who
 * hosts no demos there (no Today page saved, #181), the review queue. First saved one wins.
 */
export function courseFallbacks(courseId: string): string[] {
  return [`/courses/${courseId}/manage/today`, `/courses/${courseId}/manage/review`];
}
