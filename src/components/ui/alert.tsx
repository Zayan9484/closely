import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/** Subtle semantic background, 1px semantic border at 30%, one 16px icon. No thick left bars. */
const alertVariants = cva(
  "group/alert relative grid w-full gap-0.5 rounded-card border px-4 py-3 text-left text-body has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2.5 *:[svg]:row-span-2 *:[svg]:mt-0.5 *:[svg]:size-4",
  {
    variants: {
      variant: {
        default: "border-border bg-card text-foreground *:[svg]:text-muted-foreground",
        info: "border-brand/30 bg-brand-subtle text-foreground *:[svg]:text-brand-text",
        success: "border-success/30 bg-success-subtle text-foreground *:[svg]:text-success",
        warning: "border-warning/30 bg-warning-subtle text-foreground *:[svg]:text-warning",
        destructive: "border-destructive/30 bg-destructive-subtle text-foreground *:[svg]:text-destructive-text",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Alert({ className, variant, ...props }: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return <div data-slot="alert" role="alert" className={cn(alertVariants({ variant }), className)} {...props} />
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="alert-title" className={cn("text-subheading group-has-[>svg]/alert:col-start-2", className)} {...props} />
  )
}

function AlertDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "text-body text-muted-foreground [&_a]:font-medium [&_a]:text-brand-text [&_a]:underline-offset-4 [&_a]:hover:underline [&_p:not(:last-child)]:mb-2",
        className
      )}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription }
