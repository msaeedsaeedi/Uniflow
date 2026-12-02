import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

/*
 * Alerts are rows on the board: a panel with a 2 px bar of the tone on the leading edge and a
 * faint tint (the landing marks "your" slot the same way). The title is in the foreground
 * colour, the tone sits only in the bar, the tint and the icon, so text keeps full contrast.
 *
 * Roles: an error or warning is announced (`alert`); a success is polite (`status`); info and
 * the default are plain content. Pass `role` to override.
 */
const alertVariants = cva(
  "group/alert relative grid w-full gap-0.5 overflow-hidden rounded-[calc(var(--radius-card)-2px)] py-3 pr-3.5 pl-4 text-left text-sm text-foreground bg-card bg-[linear-gradient(var(--tint),var(--tint))] shadow-[inset_0_1px_0_var(--hl),0_0_0_1px_var(--border)] [--tint:transparent] before:absolute before:inset-y-0 before:left-0 before:w-0.5 has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pr-18 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2.5 *:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "before:bg-border-strong *:[svg]:text-muted-foreground",
        // The tint is laid over the card colour, so it reads the same on any surface.
        info: "[--tint:color-mix(in_oklab,var(--info)_6%,transparent)] before:bg-info *:[svg]:text-info",
        success: "[--tint:color-mix(in_oklab,var(--success)_6%,transparent)] before:bg-success *:[svg]:text-success",
        warning: "[--tint:color-mix(in_oklab,var(--warning)_7%,transparent)] before:bg-warning *:[svg]:text-warning",
        destructive: "[--tint:color-mix(in_oklab,var(--destructive)_7%,transparent)] before:bg-destructive *:[svg]:text-destructive",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

const ROLES = { default: undefined, info: undefined, success: "status", warning: "alert", destructive: "alert" } as const

function Alert({
  className,
  variant,
  role,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      data-variant={variant ?? "default"}
      role={role ?? ROLES[variant ?? "default"]}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        "font-medium group-has-[>svg]/alert:col-start-2 [&_a]:underline [&_a]:underline-offset-3",
        className
      )}
      {...props}
    />
  )
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "text-sm text-balance text-muted-foreground group-has-[>svg]/alert:col-start-2 md:text-pretty [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4",
        className
      )}
      {...props}
    />
  )
}

function AlertAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-action"
      className={cn("absolute top-2.5 right-2.5", className)}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription, AlertAction }
