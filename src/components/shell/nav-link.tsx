"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "@/components/app-link";
import type { ComponentProps } from "react";

/**
 * A navigation link that marks itself as the current page (`aria-current="page"`, styled from
 * that attribute). The shell around it stays a server component: layouts don't re-render on
 * client navigation, so only this leaf reads the path.
 */
export function NavLink({ match = "prefix", ...props }: ComponentProps<typeof Link> & { href: string; match?: "exact" | "prefix" }) {
  const pathname = usePathname();
  const current = match === "exact" ? pathname === props.href : pathname === props.href || pathname.startsWith(`${props.href}/`);
  return <Link aria-current={current ? "page" : undefined} {...props} />;
}

/** Closes an open popover menu (the account menu, the phone's More sheet) after a navigation. */
export function ClosePopoversOnNavigate({ ids }: { ids: string[] }) {
  const pathname = usePathname();
  const key = ids.join(" ");
  useEffect(() => {
    // A no-op for a popover that is already closed.
    for (const id of key.split(" ")) document.getElementById(id)?.hidePopover?.();
  }, [pathname, key]);
  return null;
}
