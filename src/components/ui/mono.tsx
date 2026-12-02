import { cn } from "@/lib/utils"

/**
 * The board's voice for codes, rooms, statuses and meta lines: condensed mono caps
 * ("CS 2001 · TUE 24 NOV · 15 MIN"). `quiet` is the meta colour.
 */
export function Mono({ className, quiet = false, ...props }: React.ComponentProps<"span"> & { quiet?: boolean }) {
  return <span data-slot="mono" className={cn("mono-caps", quiet && "text-text-3", className)} {...props} />
}

/**
 * A time in board type: mono, tabular, with a machine-readable `dateTime` for assistive tech
 * and calendars. Format it with `fmtTime` / `fmt` (lib/time) in the course timezone.
 */
export function TimeText({ date, children, className }: { date: Date; children: React.ReactNode; className?: string }) {
  return (
    <time dateTime={date.toISOString()} className={cn("font-mono [font-stretch:87.5%] tabular-nums", className)}>
      {children}
    </time>
  )
}
