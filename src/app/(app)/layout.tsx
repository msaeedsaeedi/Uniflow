import { cookies } from "next/headers";
import { Analytics } from "@/components/analytics";
import { OfflineOwner } from "@/components/pwa";
import { AppShell } from "@/components/shell/app-shell";
import { offlineOwner } from "@/server/offline-owner";
import { SurveyHost } from "@/components/survey";
import { analyticsEnabled } from "@/server/analytics-config";
import { requireUser } from "@/server/auth/session";
import { sharesUsageData } from "@/server/services/accounts";
import { listNavCourses, myRoleKinds } from "@/server/services/courses";
import { unreadCount } from "@/server/services/inbox";
import { offlineNeeds } from "@/domain/offline-pages";
import { parseScheme, SCHEME_COOKIE, schemeMarker } from "@/lib/scheme";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  // The product team's account is never tracked or surveyed: it would skew what it reads.
  const enabled = analyticsEnabled() && !user.isPlatform;
  const outsideCourses = user.isAdmin || Boolean(user.isPlatform);
  const [share, roles, courses, unread, jar] = await Promise.all([
    enabled && sharesUsageData(user),
    myRoleKinds(user),
    // Admins and platform accounts never join courses (ADR-016): nothing to list.
    outsideCourses ? [] : listNavCourses(user),
    unreadCount(user),
    cookies(),
  ]);
  // Only what this account's role uses is set up on the device (#179).
  const needs = offlineNeeds({ outsideCourses, staff: roles.staff });
  // The scheme chosen in Account, as a marker tokens.css lifts to the root (ADR-041).
  const scheme = schemeMarker(parseScheme(jar.get(SCHEME_COOKIE)?.value));
  return (
    <>
      {scheme && <div hidden data-scheme={scheme} />}
      <AppShell user={user} roles={roles} courses={courses} unread={unread} marks={needs.marks}>
        {children}
      </AppShell>
      <OfflineOwner owner={offlineOwner(user.id)} needs={needs} />
      {!user.isPlatform && <SurveyHost />}
      <Analytics enabled={enabled} share={share} />
    </>
  );
}
