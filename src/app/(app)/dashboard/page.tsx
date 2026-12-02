import Link from "@/components/app-link";
import { courseFallbacks } from "@/lib/offline-urls";
import { redirect } from "next/navigation";
import { ArrowRight, ExternalLink, MapPin, Plus, UserRound } from "lucide-react";
import { AddToCalendar } from "@/components/add-to-calendar";
import { DemoDaySummary } from "@/components/demo-day";
import { List, Row } from "@/components/layout/list";
import { EmptyState, PageHeader } from "@/components/layout/page-header";
import { Section } from "@/components/layout/section";
import { Countdown } from "@/components/live";
import { StatusBadge } from "@/components/status-badge";
import { TaskList } from "@/components/task-list";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardMeta, CardTitle } from "@/components/ui/card";
import { Flap } from "@/components/ui/flap";
import { Mono } from "@/components/ui/mono";
import { DEFAULT_TIMEZONE, fmt, fmtTime, fmtTimeRange } from "@/lib/time";
import { plural } from "@/lib/utils";
import { requireUser } from "@/server/auth/session";
import { bookingCalendarOptions } from "@/server/services/calendar";
import { getDemoDay } from "@/server/services/demo-day";
import { canCreateCourseFor, myRoleKinds } from "@/server/services/courses";
import { getHome, type Home, type Task } from "@/server/services/home";

type Studying = NonNullable<Home["studying"]>;
type Booking = Studying["upcoming"][number];
type HomeCourse = NonNullable<Home["teaching"]>["courses"][number];

export const metadata = { title: "Home" };

const TONE_ORDER: Record<Task["tone"], number> = { danger: 0, warning: 1, info: 2 };

/*
 * Home answers three questions, in this order (docs ch. 3):
 *   1. What's next? One board: today's demo day for hosts, the next demo for students. It holds
 *      the page's one amber action.
 *   2. What needs me? Every task from every course, most urgent first, in one list.
 *   3. Where are my courses? Rows, by code.
 * Teaching and studying are no longer separate sections: the course rows and tasks say which is
 * which, so people in both roles read one page instead of two (Hick).
 */
export default async function DashboardPage() {
  const user = await requireUser();
  // Admins run the platform and never join courses: the console is their home.
  if (user.isAdmin) redirect("/admin");
  // Platform accounts (product team) have no courses either: their home is /platform.
  if (user.isPlatform) redirect("/platform");
  const now = new Date();
  const home = await getHome(user, now);
  const [roles, canCreate] = await Promise.all([home.teaching ? myRoleKinds(user) : null, canCreateCourseFor(user)]);
  const demoDay = roles?.hosts ? await getDemoDay(user, { now }) : null;
  const firstName = user.name.split(" ")[0];

  const tasks = [...(home.teaching?.tasks ?? []), ...(home.studying?.tasks ?? [])].sort((a, b) => TONE_ORDER[a.tone] - TONE_ORDER[b.tone]);
  const courses = [...(home.teaching?.courses ?? []), ...(home.studying?.courses ?? [])];
  const upcoming = home.studying?.upcoming ?? [];
  const toBook = home.studying?.toBook;

  return (
    <div className="space-y-10">
      <PageHeader
        meta={fmt(now, DEFAULT_TIMEZONE, "EEE d MMM")}
        title={`Hi, ${firstName}`}
        actions={
          canCreate.ok && (
            <Button asChild variant="secondary" size="sm">
              <Link href="/courses/new">
                <Plus /> New course
              </Link>
            </Button>
          )
        }
      />

      {!home.hasAnyCourse && (
        <EmptyState title="You're not in any course yet">Your TA or instructor adds you by email; we&apos;ll let you know. Staff can create a course.</EmptyState>
      )}

      {(demoDay || upcoming.length > 0 || (toBook && toBook.count > 0)) && (
        <Section id="next" title="Next up">
          <div className="grid gap-4">
            {demoDay && <DemoDaySummary data={demoDay} now={now} />}
            {upcoming[0] ? (
              <NextDemo booking={upcoming[0]} now={now} primary={!demoDay} />
            ) : (
              toBook && toBook.count > 0 && <ToBook count={toBook.count} href={toBook.href} primary={!demoDay} />
            )}
          </div>
        </Section>
      )}

      {home.hasAnyCourse && (
        <Section id="tasks" title="Needs you" count={tasks.length || undefined}>
          <TaskList tasks={tasks} empty="Nothing needs you right now. We'll tell you when something does." />
        </Section>
      )}

      {upcoming.length > 1 && (
        <Section id="upcoming" title="Later">
          <List>
            {upcoming.slice(1).map((b) => (
              <UpcomingRow key={b.id} booking={b} />
            ))}
          </List>
        </Section>
      )}

      {courses.length > 0 && (
        <Section id="courses" title="Courses" count={courses.length}>
          <List>
            {courses.map((c) => (
              <CourseRow key={c.id} course={c} />
            ))}
          </List>
        </Section>
      )}

      {home.archived.length > 0 && (
        <details className="group/arch text-sm">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-full py-1 text-muted-foreground transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden">
            <ArrowRight aria-hidden className="size-3.5 transition-transform duration-(--dur-1) group-open/arch:rotate-90" />
            {plural(home.archived.length, "archived course")}
          </summary>
          <List className="mt-3">
            {home.archived.map((c) => (
              <Row
                key={c.id}
                href={c.role === "STUDENT" ? `/courses/${c.id}` : `/courses/${c.id}/manage`}
                offlineFallback={c.role === "STUDENT" ? undefined : courseFallbacks(c.id)}
                leading={<CourseCode code={c.code} />}
                title={c.title}
                detail={c.term}
              />
            ))}
          </List>
        </details>
      )}
    </div>
  );
}

/* ── Next up ── */

/** The student's next demo as a board: the time on split-flap cells, where and with whom, and what to do. */
function NextDemo({ booking: b, now, primary }: { booking: Booking; now: Date; primary: boolean }) {
  const tz = b.assignment.course.timezone;
  const venue = b.slot.venue;
  const started = b.slot.startsAt <= now;
  const href = `/courses/${b.assignment.courseId}/assignments/${b.assignment.id}`;
  return (
    <Card variant="board" className="gap-4">
      <CardHeader>
        <CardMeta>
          {b.assignment.course.code} · Your next demo
        </CardMeta>
        <CardTitle className="text-lg">
          <Link href={href} className="rounded-sm underline-offset-4 hover:underline">
            {b.assignment.title}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <Flap text={fmtTime(b.slot.startsAt, tz)} tone={started ? "success" : "default"} className="text-[24px] sm:text-[28px]" />
          <div className="min-w-0 space-y-1 text-[13px] text-muted-foreground">
            <p className="text-foreground">
              {fmt(b.slot.startsAt, tz, "EEE d MMM")} ·{" "}
              {started ? (
                <span className="text-success">
                  In progress, <Countdown to={b.slot.endsAt.toISOString()} now={now.toISOString()} mode="left" />
                </span>
              ) : (
                <Countdown to={b.slot.startsAt.toISOString()} now={now.toISOString()} mode="demo" />
              )}
            </p>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex max-w-full min-w-0 items-center gap-1">
                <MapPin aria-hidden className="size-3.5 shrink-0" />
                <span className="truncate">{venue ? [venue.name, venue.location].filter(Boolean).join(", ") : "Venue to be announced"}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <UserRound aria-hidden className="size-3.5 shrink-0" /> {b.slot.ta.name}
              </span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AddToCalendar options={bookingCalendarOptions(b)} />
          {venue?.meetingUrl ? (
            <Button asChild variant={primary ? "primary" : "secondary"}>
              <a href={venue.meetingUrl} target="_blank" rel="noreferrer">
                <ExternalLink /> Join online
              </a>
            </Button>
          ) : (
            <Button asChild variant={primary ? "primary" : "secondary"}>
              <Link href={href}>
                Details <ArrowRight data-icon="inline-end" />
              </Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

/** Nothing booked yet: how many demos are waiting, and the way to book the most urgent. */
function ToBook({ count, href, primary }: { count: number; href: string | null; primary: boolean }) {
  return (
    <Card variant="board">
      <CardContent className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <CardMeta>Your next demo</CardMeta>
          <p className="text-base type-key">Nothing booked · {plural(count, "demo")} to book</p>
        </div>
        {href && (
          <Button asChild variant={primary ? "primary" : "secondary"}>
            <Link href={href}>
              Book a slot <ArrowRight data-icon="inline-end" />
            </Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

/* ── Rows ── */

function UpcomingRow({ booking: b }: { booking: Booking }) {
  const tz = b.assignment.course.timezone;
  const venue = b.slot.venue;
  return (
    <Row
      href={`/courses/${b.assignment.courseId}/assignments/${b.assignment.id}`}
      leading={<CourseCode code={b.assignment.course.code} />}
      title={b.assignment.title}
      detail={[venue?.name ?? "Venue to be announced", `with ${b.slot.ta.name}`].join(" · ")}
      meta={
        <Mono className="text-[11px] text-foreground">
          {fmt(b.slot.startsAt, tz, "EEE d MMM")} · {fmtTimeRange(b.slot.startsAt, b.slot.endsAt, tz)}
        </Mono>
      }
    />
  );
}

function CourseRow({ course: c }: { course: HomeCourse }) {
  const staff = c.role !== "STUDENT";
  return (
    <Row
      href={staff ? `/courses/${c.id}/manage` : `/courses/${c.id}`}
      offlineFallback={staff ? courseFallbacks(c.id) : undefined}
      leading={<CourseCode code={c.code} />}
      title={c.title}
      detail={c.term}
      meta={
        staff ? (
          <>
            <span className="hidden tabular-nums sm:inline">{plural(c.studentCount, "student")}</span>
            <StatusBadge status={c.role} />
          </>
        ) : undefined
      }
    />
  );
}

/** A course code in the board's mono, a fixed width so titles line up down the list. */
function CourseCode({ code }: { code: string }) {
  return <Mono className="w-16 truncate text-[11px] text-text-3">{code}</Mono>;
}
