"use client";

import { Mail } from "lucide-react";
import { recordOutreachAction } from "@/app/actions/admin";
import { buttonVariants } from "@/components/ui/button";

/** Opens the follow-up as a Gmail draft in a new tab, and records that it was opened. */
export function EmailButton({ userId, href, name }: { userId: string; href: string; name: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => void recordOutreachAction(userId)}
      className={buttonVariants({ variant: "outline", size: "sm" })}
      aria-label={`Email ${name} (opens Gmail)`}
    >
      <Mail className="size-4" /> Email
    </a>
  );
}
