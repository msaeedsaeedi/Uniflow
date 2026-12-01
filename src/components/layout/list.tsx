import { ChevronRight } from "lucide-react";
import Link from "@/components/app-link";
import { cn } from "@/lib/utils";

/*
 * Lists are the board's rows (docs ch. 5): one panel, hairlines between rows, and the whole row is
 * the target (Fitts: the widest thing on the screen is the easiest to hit). A row says what it is
 * on the left and its state or time on the right, in mono.
 *
 * Interaction: hover lifts the row's light, a press darkens it, the chevron nudges toward where it
 * goes. Focus is an inset amber outline, so it isn't clipped by the panel's rounded edge.
 */

export function List({ className, children, label }: { className?: string; children: React.ReactNode; label?: string }) {
  return (
    <ul aria-label={label} className={cn("divide-y overflow-hidden rounded-card material-panel", className)}>
      {children}
    </ul>
  );
}

const rowBase = "group/row flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left text-sm pointer-fine:min-h-12";
const rowInteractive =
  "transition-colors duration-(--dur-1) hover:bg-surface-2 active:bg-[color-mix(in_oklab,var(--surface-2),var(--foreground)_4%)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus";

export type RowProps = {
  /** The row's link; without it the row is plain content. */
  href?: string;
  offlineFallback?: string | readonly string[];
  /** An icon or a small mark on the left. */
  leading?: React.ReactNode;
  title: React.ReactNode;
  /** One line under the title, truncated. */
  detail?: React.ReactNode;
  /** State, time or count on the right, before the chevron. */
  meta?: React.ReactNode;
  /** Marks the row as the user's own (the landing's booked row: a green bar and tint). */
  mine?: boolean;
  className?: string;
};

export function Row({ href, offlineFallback, leading, title, detail, meta, mine, className }: RowProps) {
  const body = (
    <>
      {leading && <span className="flex shrink-0 items-center text-muted-foreground">{leading}</span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-foreground">{title}</span>
        {detail && <span className="mt-0.5 block truncate text-xs text-muted-foreground">{detail}</span>}
      </span>
      {meta && <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">{meta}</span>}
      {href && (
        <ChevronRight
          aria-hidden
          className="size-4 shrink-0 text-text-3 transition-transform duration-(--dur-1) ease-(--ease-out) group-hover/row:translate-x-0.5 group-hover/row:text-muted-foreground"
        />
      )}
    </>
  );
  const mark = mine && "bg-success/6 shadow-[inset_2px_0_0_var(--success)]";
  return (
    <li>
      {href ? (
        <Link href={href} offlineFallback={offlineFallback} className={cn(rowBase, rowInteractive, mark, className)}>
          {body}
        </Link>
      ) : (
        <div className={cn(rowBase, mark, className)}>{body}</div>
      )}
    </li>
  );
}
