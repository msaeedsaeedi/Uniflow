"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";

/** How often the count checks for new notifications while the tab is visible. */
export const BELL_POLL_MS = 30_000;
/**
 * Pages that show notification-driven data without forms, so they reload their data when
 * something new arrives. Everywhere else only the count changes, so nothing moves under
 * someone who is typing.
 */
const REFRESH_ON_NEW = [/^\/notifications$/, /^\/dashboard$/, /^\/bookings$/];

/*
 * One poller for the whole page, however many places show the count (the sidebar and the
 * phone's bottom bar): it starts with the first subscriber and stops with the last. It checks
 * `/api/notifications/unread` every 30 seconds while the tab is visible, straight away when the
 * tab comes back, and when a push arrives (the service worker posts `uniflow:push`; workers from
 * before the rename post `slotty:push`, #138).
 */
type State = { count: number; base: number } | null;
let state: State = null;
let last = 0;
/** The server's count the latest poll started from: a poll only counts until the server sends a fresher one. */
let base = 0;
let stopped = false;
let onNew: (() => void) | null = null;
const listeners = new Set<() => void>();

async function check() {
  if (stopped || document.visibilityState !== "visible") return;
  try {
    const res = await fetch("/api/notifications/unread", { cache: "no-store" });
    if (res.status === 401) {
      stopped = true; // signed out elsewhere; the next navigation goes to /login
      return;
    }
    if (!res.ok) return;
    const { count } = (await res.json()) as { count: number };
    if (count > last) onNew?.();
    last = count;
    state = { count, base };
    listeners.forEach((l) => l());
  } catch {
    // Offline or a blip: try again on the next tick.
  }
}

function start() {
  const timer = setInterval(check, BELL_POLL_MS);
  const onVisible = () => void check();
  const onMessage = (e: MessageEvent) => {
    if (e.data?.type === "uniflow:push" || e.data?.type === "slotty:push") void check();
  };
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("focus", onVisible);
  navigator.serviceWorker?.addEventListener("message", onMessage);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("focus", onVisible);
    navigator.serviceWorker?.removeEventListener("message", onMessage);
  };
}

let stop: (() => void) | null = null;
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) stop = start();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) stop?.();
  };
}

/**
 * The unread count: the server's `initial` until a poll finds something newer. A fresher server
 * render (navigation, refresh, Server Action) resets it to the server's count.
 */
function useUnread(initial: number) {
  const router = useRouter();
  const pathname = usePathname();
  const polled = useSyncExternalStore(subscribe, () => state, () => null);
  useEffect(() => {
    last = initial;
    base = initial;
  }, [initial]);
  useEffect(() => {
    onNew = () => {
      if (REFRESH_ON_NEW.some((re) => re.test(pathname))) router.refresh();
    };
  }, [pathname, router]);
  return polled && polled.base === initial ? polled.count : initial;
}

/**
 * The count beside "Notifications": a badge for the eye, and " (3 unread)" for screen readers,
 * so the link's name is "Notifications (3 unread)" and its visible label stays in it (WCAG 2.5.3).
 */
export function UnreadCount({ initial, className }: { initial: number; className?: string }) {
  const count = useUnread(initial);
  return (
    <>
      <span className="sr-only"> ({count} unread)</span>
      {count > 0 && (
        <span aria-hidden data-testid="bell-count" className={className}>
          {count > 99 ? "99+" : count}
        </span>
      )}
    </>
  );
}
