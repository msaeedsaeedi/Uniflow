import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

/*
 * Badges are the landing's chips: a pill outline with the label in mono caps, the board's
 * status voice. The tone tints edge, fill and text together; the label always says the state
 * in words, so colour is never the only signal (WCAG 1.4.1).
 *
 * `default`, `secondary`, `destructive`, `outline`, `ghost` and `link` are shadcn's names, kept
 * for existing call sites.
 */
// Written out in full: Tailwind only finds class names that appear whole in the source.
const info = "border-info/40 bg-info/10 text-info"
const success = "border-success/40 bg-success/10 text-success"
const warning = "border-warning/40 bg-warning/10 text-warning"
const danger = "border-destructive/40 bg-destructive/10 text-destructive"

const badgeVariants = cva(
  "group/badge inline-flex h-[1.375rem] w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border px-2 mono-caps text-[11px] leading-none whitespace-nowrap transition-colors has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        neutral: "border-border-strong text-muted-foreground",
        info,
        success,
        warning,
        danger,
        /* The one action-coloured badge: a count that needs you (Requests 3). */
        action: "border-transparent bg-primary text-primary-foreground",
        default: "border-transparent bg-primary text-primary-foreground [a]:hover:bg-(--amber-hover)",
        secondary: "border-border-strong bg-surface-2 text-foreground",
        destructive: danger,
        outline: "border-border-strong text-foreground [a]:hover:bg-surface-2",
        ghost: "border-transparent text-muted-foreground hover:bg-surface-2",
        link: "border-transparent text-foreground underline underline-offset-4",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
)

function Badge({
  className,
  variant = "neutral",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
