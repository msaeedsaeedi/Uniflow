import * as React from "react"
import { cn } from "@/lib/utils"

/** A recessed field (materials.css). 16 px text on touch screens, so iOS doesn't zoom on focus. */

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-control px-3 py-1 file:mr-3 file:inline-flex file:h-full file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground material-field w-full min-w-0 rounded-field border text-base text-foreground transition-[border-color,box-shadow] duration-(--dur-1) placeholder:text-text-3 disabled:cursor-not-allowed disabled:bg-none disabled:bg-surface-2 disabled:text-text-3 disabled:shadow-none pointer-fine:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Input }
