import * as React from "react"
import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-20 px-3 py-2 leading-relaxed material-field w-full min-w-0 rounded-field border text-base text-foreground transition-[border-color,box-shadow] duration-(--dur-1) placeholder:text-text-3 disabled:cursor-not-allowed disabled:bg-none disabled:bg-surface-2 disabled:text-text-3 disabled:shadow-none pointer-fine:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
