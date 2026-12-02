import { Bell, BarChart3, CalendarClock, ChevronsUpDown, Ellipsis, House, Shield, Ticket, UserRound } from "lucide-react";
import Link from "@/components/app-link";
import { ConnectionIndicator } from "@/components/connection-indicator";
import { FeedbackButton } from "@/components/feedback-button";
import { InstallButton } from "@/components/pwa";
import { SignOutButton } from "@/components/sign-out-button";
import { UniflowMark } from "@/components/uniflow-mark";
import { courseFallbacks } from "@/lib/offline-urls";
import { cn } from "@/lib/utils";
import { offlineOwner } from "@/server/offline-owner";
import type { Actor } from "@/server/services/access";
import { ClosePopoversOnNavigate, NavLink } from "./nav-link";
import { UnreadCount } from "./unread";

/*
 * The signed-in app's frame (docs ch. 5, "App shell"; ADR-041). A server component: navigation,
 * courses and account are rendered on the server and ship as HTML. The only client code is the
 * leaves that need the browser: `NavLink` (current page), `UnreadCount` (live count), the
 * connection indicator, feedback and sign-out. Menus are native popovers: no script to open,
 * close, dismiss on Escape or click outside.
 *
 * Desktop (lg+): a sidebar at the edge (Fitts: an infinite-width target along the screen edge).
 * Phone: a slim top bar and a bottom bar under the thumb, with "More" for courses and account.
 */

export type ShellCourse = { id: string; code: string; title: string; staff: boolean };

export type ShellProps = {
  user: Actor;
  roles: { staff: boolean; student: boolean; hosts: boolean };
  courses: ShellCourse[];
  unread: number;
  marks: boolean;
  children: React.ReactNode;
};

type Item = { href: string; label: string; icon: typeof House; match?: "exact" | "prefix" };

/** Courses shown in the sidebar before "All courses": keeps the shell small on every saved page (#159). */
const COURSE_LIMIT = 8;
const ACCOUNT_MENU = "account-menu";
const MORE_SHEET = "more-sheet";

function primaryItems(user: Actor, roles: ShellProps["roles"]): Item[] {
  // Admins run the platform and never join courses, so the console is all they need.
  if (user.isAdmin) return [{ href: "/admin", label: "Administration", icon: Shield }];
  // The product team's dedicated account sees only its own area.
  if (user.isPlatform) return [{ href: "/platform", label: "Platform", icon: BarChart3 }];
  return [
    { href: "/dashboard", label: "Home", icon: House, match: "exact" },
    ...(roles.hosts ? [{ href: "/today", label: "Demo day", icon: CalendarClock }] : []),
    ...(roles.student ? [{ href: "/bookings", label: "My demos", icon: Ticket }] : []),
  ];
}

export function AppShell({ user, roles, courses, unread, marks, children }: ShellProps) {
  const items = primaryItems(user, roles);
  const owner = offlineOwner(user.id);
  const inCourses = !user.isAdmin && !user.isPlatform;
  const home = items[0].href;
  const renderedAt = new Date().toISOString();

  return (
    <div className="material-canvas material-grain flex min-h-dvh flex-1 flex-col lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground type-key focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      {/* ── Desktop sidebar ── */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r lg:flex">
        <div aria-hidden className="material-haze pointer-events-none absolute inset-x-0 top-0 h-48" />
        <div className="relative flex h-14 items-center px-4">
          <Link href={home} className="flex items-center gap-2 rounded-full type-key">
            <UniflowMark className="size-5 text-primary-text" />
            Uniflow
          </Link>
        </div>

        <nav aria-label="Main" className="relative flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-2.5 pb-4 [scrollbar-width:thin]">
          <ul className="space-y-0.5">
            {items.map((item) => (
              <li key={item.href}>
                <SideLink href={item.href} match={item.match} icon={item.icon}>
                  {item.label}
                </SideLink>
              </li>
            ))}
          </ul>

          {inCourses && <CourseGroups courses={courses} />}
        </nav>

        <div className="relative border-t p-2.5">
          <AccountButton user={user} />
        </div>
        <AccountMenu id={ACCOUNT_MENU} owner={owner} className="bottom-16 left-2.5 w-56" />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/*
         * The top bar, on every screen size: the wordmark on phones; the connection state, install
         * and feedback (each rendered once: they hold listeners and announce changes); the bell on desktop.
         */}
        <header className="motion-scroll-edge sticky top-0 z-30 flex h-12 items-center gap-1 border-b bg-background/85 px-3 backdrop-blur-md lg:border-transparent lg:px-6">
          <Link href={home} className="flex items-center gap-2 rounded-full type-key lg:hidden">
            <UniflowMark className="size-5 text-primary-text" />
            Uniflow
          </Link>
          <div className="ml-auto flex items-center gap-1">
            <ConnectionIndicator owner={owner} renderedAt={renderedAt} marks={marks} />
            <InstallButton />
            {inCourses && <FeedbackButton />}
            {/* Desktop: the bell in the top-right corner, where people look for it. Phones keep it in the bottom bar, under the thumb. */}
            <NavLink
              href="/notifications"
              className="relative hidden size-control items-center justify-center rounded-full text-muted-foreground transition-colors duration-(--dur-1) hover:bg-surface-2 hover:text-foreground aria-[current=page]:bg-surface-2 aria-[current=page]:text-foreground lg:inline-flex"
            >
              <Bell aria-hidden className="size-4" />
              <span className="sr-only">Notifications</span>
              <UnreadCount
                initial={unread}
                className="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-primary px-1 text-center font-mono text-[10px] leading-4 text-primary-foreground shadow-[0_0_0_2px_var(--background)]"
              />
            </NavLink>
          </div>
        </header>

        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-[calc(5rem+env(safe-area-inset-bottom))] outline-none sm:px-6 sm:pt-6 lg:px-10 lg:pt-2 lg:pb-12">
          {children}
        </main>
      </div>

      {/* ── Phone bottom bar: labelled icons under the thumb ── */}
      <nav
        aria-label="Main"
        // While the More sheet is open the bar sits under it: hidden, so nothing behind the sheet can be hit.
        className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden [:root:has(#more-sheet:popover-open)_&]:invisible"
      >
        <ul className="mx-auto flex max-w-md">
          {items.map((item) => (
            <li key={item.href} className="flex-1">
              <BarLink href={item.href} match={item.match} icon={item.icon} label={item.label} />
            </li>
          ))}
          <li className="flex-1">
            <BarLink href="/notifications" icon={Bell} label="Notifications" unread={unread} />
          </li>
          <li className="flex-1">
            <button type="button" popoverTarget={MORE_SHEET} className={barItem}>
              <Ellipsis aria-hidden className="size-5" />
              More
            </button>
          </li>
        </ul>
      </nav>
      <MoreSheet id={MORE_SHEET} owner={owner} courses={inCourses ? courses : []} />

      <ClosePopoversOnNavigate ids={[ACCOUNT_MENU, MORE_SHEET]} />
    </div>
  );
}

/* ── Pieces ── */

const sideItem =
  "group/side flex h-control items-center gap-2.5 rounded-lg px-2.5 text-sm text-muted-foreground transition-colors duration-(--dur-1) hover:bg-surface-2 hover:text-foreground aria-[current=page]:bg-card aria-[current=page]:text-foreground aria-[current=page]:shadow-[inset_0_1px_0_var(--hl),0_0_0_1px_var(--border),0_1px_2px_var(--ring-shade)]";

function SideLink({ href, match, icon: Icon, offlineFallback, children }: { href: string; match?: "exact" | "prefix"; icon?: typeof House; offlineFallback?: readonly string[]; children: React.ReactNode }) {
  return (
    <NavLink href={href} match={match} offlineFallback={offlineFallback} className={sideItem}>
      {Icon && <Icon aria-hidden className="size-4 shrink-0 group-aria-[current=page]/side:text-primary-text" />}
      {children}
    </NavLink>
  );
}

/** Teaching and studying courses, by code; past COURSE_LIMIT, the rest are on Home. */
function CourseGroups({ courses }: { courses: ShellCourse[] }) {
  const groups = [
    { label: "Teaching", items: courses.filter((c) => c.staff) },
    { label: "Studying", items: courses.filter((c) => !c.staff) },
  ].filter((g) => g.items.length > 0);
  if (groups.length === 0) return null;
  let budget = COURSE_LIMIT;
  return (
    <>
      {groups.map((g) => {
        const shown = g.items.slice(0, Math.max(budget, 0));
        budget -= shown.length;
        const id = `courses-${g.label.toLowerCase()}`;
        return (
          <div key={g.label} className="space-y-1">
            <h2 id={id} className="mono-caps px-2.5 text-[10px] text-text-3">
              {g.label}
            </h2>
            <ul aria-labelledby={id} className="space-y-0.5">
              {shown.map((c) => (
                <li key={c.id}>
                  <CourseLink course={c} />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {budget < 0 || courses.length > COURSE_LIMIT ? (
        <Link href="/dashboard" className="px-2.5 text-xs text-text-3 underline-offset-4 hover:text-foreground hover:underline">
          All courses
        </Link>
      ) : null}
    </>
  );
}

function CourseLink({ course: c }: { course: ShellCourse }) {
  return (
    <NavLink
      href={c.staff ? `/courses/${c.id}/manage` : `/courses/${c.id}`}
      offlineFallback={c.staff ? courseFallbacks(c.id) : undefined}
      className={cn(sideItem, "gap-2")}
    >
      <span className="mono-caps w-14 shrink-0 truncate text-[10.5px] text-text-3 group-aria-[current=page]/side:text-primary-text">{c.code}</span>
      <span className="truncate">{c.title}</span>
    </NavLink>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

function AccountButton({ user }: { user: Actor }) {
  return (
    <button
      type="button"
      popoverTarget={ACCOUNT_MENU}
      className="mr-auto flex h-control min-w-0 flex-1 items-center gap-2 rounded-lg px-1.5 text-left text-sm transition-colors duration-(--dur-1) hover:bg-surface-2"
    >
      <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full material-key border font-mono text-[10px]">
        {initials(user.name)}
      </span>
      {/* The name stays in the button's name, so the visible label is part of it (WCAG 2.5.3). */}
      <span className="sr-only">Account menu, </span>
      <span className="truncate">{user.name}</span>
      <ChevronsUpDown aria-hidden className="ml-auto size-3.5 shrink-0 text-text-3" />
    </button>
  );
}

const menuItem = "flex h-control w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-foreground hover:bg-surface-2";

/** Account links in a native popover: Escape and a click outside close it, no script needed. */
function AccountMenu({ id, owner, className }: { id: string; owner: string; className?: string }) {
  return (
    <div id={id} popover="auto" className={cn("motion-pop fixed inset-auto m-0 rounded-card p-1.5 text-foreground material-panel bg-popover", className)}>
      <Link href="/account" className={menuItem}>
        <UserRound aria-hidden className="size-4 text-muted-foreground" /> Account
      </Link>
      <div className="my-1 border-t" />
      <SignOutRow owner={owner} />
    </div>
  );
}

function SignOutRow({ owner }: { owner: string }) {
  return <SignOutButton owner={owner} layout="row" />;
}

const barItem =
  "flex h-14 w-full flex-col items-center justify-center gap-0.5 text-[11px] text-muted-foreground transition-colors duration-(--dur-1) aria-[current=page]:text-foreground [&[aria-current=page]_svg]:text-primary-text";

function BarLink({ href, match, icon: Icon, label, unread }: { href: string; match?: "exact" | "prefix"; icon: typeof House; label: string; unread?: number }) {
  return (
    <NavLink href={href} match={match} className={cn(barItem, "relative")}>
      <Icon aria-hidden className="size-5" />
      {label}
      {unread !== undefined && (
        <UnreadCount
          initial={unread}
          className="absolute top-1.5 left-[calc(50%+0.4rem)] min-w-4 rounded-full bg-primary px-1 text-center font-mono text-[10px] leading-4 text-primary-foreground"
        />
      )}
    </NavLink>
  );
}

/** The phone's "More": courses and account, as a sheet from the bottom (a native popover). */
function MoreSheet({ id, owner, courses }: { id: string; owner: string; courses: ShellCourse[] }) {
  return (
    <div
      id={id}
      popover="auto"
      aria-label="More"
      data-from="bottom"
      className="motion-pop fixed inset-x-0 top-auto bottom-0 m-0 max-h-[80dvh] backdrop:bg-black/40 w-full max-w-none overflow-y-auto rounded-t-[calc(var(--radius-card)+4px)] border-t bg-popover p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-foreground shadow-[0_-20px_40px_-20px_var(--drop)]"
    >
      <div className="relative mb-2 flex items-center justify-center">
        <span aria-hidden className="h-1 w-10 rounded-full bg-border-strong" />
        {/* Escape and a tap outside close it too; this is the visible way, for touch and screen readers. */}
        <button type="button" popoverTarget={id} popoverTargetAction="hide" className="absolute right-0 h-control rounded-full px-3 text-sm text-muted-foreground hover:bg-surface-2 hover:text-foreground">
          Done
        </button>
      </div>
      {courses.length > 0 && (
        <div className="mb-3 space-y-1">
          <h2 className="mono-caps px-2.5 text-[10px] text-text-3">Courses</h2>
          <ul className="space-y-0.5">
            {courses.slice(0, COURSE_LIMIT).map((c) => (
              <li key={c.id}>
                <CourseLink course={c} />
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="border-t pt-2">
        <Link href="/account" className={menuItem}>
          <UserRound aria-hidden className="size-4 text-muted-foreground" /> Account
        </Link>
        <SignOutRow owner={owner} />
      </div>
    </div>
  );
}

