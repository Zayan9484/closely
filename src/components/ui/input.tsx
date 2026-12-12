import * as React from "react"
import { cn } from "@/lib/utils"

/** Shared field styling for Input, Textarea and select-like controls. */
export const fieldClasses =
  "w-full min-w-0 rounded-lg border border-input bg-card text-body text-foreground transition-[border-color,box-shadow] duration-150 ease-out outline-none placeholder:text-subtle-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        fieldClasses,
        "h-10 px-3 file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-label file:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export { Input }
