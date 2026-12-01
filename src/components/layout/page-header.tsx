import Link from "@/components/app-link";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The top of every page: an optional way back, a meta line in mono caps (date, course code),
 * the title, at most one line of description, and the page's actions on the right. Keep the
 * description short or leave it out: the title names the task.
 */
export function PageHeader({
  title,
  description,
  meta,
  back,
  actions,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Mono caps line above the title ("TUE 2 DEC", "CS 350 · FALL 2026"). */
  meta?: React.ReactNode;
  /** `offlineFallback`: saved pages to go back to instead, offline (#175; see `AppLink`). */
  back?: { href: string; label: string; offlineFallback?: string | readonly string[] };
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-8 space-y-3">
      {back && (
        <Link
          href={back.href}
          offlineFallback={back.offlineFallback}
          className="group/back -ml-1 inline-flex items-center gap-1 rounded-full py-0.5 pr-2 pl-1 text-sm text-muted-foreground transition-colors duration-(--dur-1) hover:text-foreground"
        >
          <ChevronLeft aria-hidden className="size-4 transition-transform duration-(--dur-1) ease-(--ease-out) group-hover/back:-translate-x-0.5" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0 space-y-1.5">
          {meta && <p className="mono-caps text-[11px] text-text-3">{meta}</p>}
          <h1 className="text-[1.625rem] leading-tight font-semibold tracking-[-0.015em] text-balance">{title}</h1>
          {description && <div className="max-w-prose text-sm text-muted-foreground">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

/** Nothing here yet: a quiet inset panel with one line, and optionally what to do about it. */
export function EmptyState({ title, children, className }: { title: string; children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-card px-6 py-8 text-center material-inset", className)}>
      <p className="text-sm font-medium">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-prose text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}
