import { cn } from "@/lib/utils"

const TONES = {
  default: "text-foreground",
  success: "text-success",
  danger: "text-destructive",
  action: "text-primary-text",
} as const

/**
 * A split-flap display, the landing's board in the app: one cell per character with a seam
 * across the middle (materials.css `flap-cell`). Only for the one time or status a view is
 * about (your next demo, a slot that just filled); everything else is plain mono text.
 *
 * Static: the server renders the final text and nothing flips, so it costs no JavaScript and
 * no layout shift. Screen readers get the text once, not one letter per cell.
 */
export function Flap({
  text,
  length,
  tone = "default",
  className,
}: {
  text: string
  /** Pad to this many cells so a column of flaps lines up. */
  length?: number
  tone?: keyof typeof TONES
  className?: string
}) {
  const cells = text.toUpperCase().padEnd(length ?? text.length, " ").split("")
  return (
    <span data-slot="flap" className={cn("inline-flex gap-0.5 motion-settle", TONES[tone], className)}>
      <span className="sr-only">{text}</span>
      {cells.map((ch, i) => (
        // A colon or a space between words isn't a tile: just room, like the board's own gaps.
        <span key={i} aria-hidden className={cn("flap-cell", (ch === ":" || ch === " ") && "[background:none] shadow-none after:hidden", ch === ":" && "w-[0.6em]", ch === " " && "w-[0.3em]")}>
          {ch === " " ? "" : ch}
        </span>
      ))}
    </span>
  )
}
