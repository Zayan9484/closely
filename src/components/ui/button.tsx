import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Loader2 } from "lucide-react"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center gap-1.5 rounded-control border border-transparent whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-out outline-hidden select-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-button hover:bg-primary-hover active:translate-y-px",
        secondary: "border-border-strong bg-card text-foreground shadow-xs hover:bg-accent active:translate-y-px aria-expanded:bg-accent",
        /** For dark (ink) bands: a light button and an outlined one. */
        inverse: "bg-ink-foreground text-ink shadow-button hover:bg-ink-foreground/90 active:translate-y-px",
        "inverse-outline": "border-ink-border bg-ink-raised/60 text-ink-foreground hover:bg-ink-raised active:translate-y-px",
        ghost: "text-foreground hover:bg-accent aria-expanded:bg-accent",
        /** Red text; filled only in a confirm dialog (destructiveSolid). */
        destructive: "text-destructive-text hover:bg-destructive-subtle",
        destructiveSolid: "bg-destructive text-primary-foreground hover:bg-destructive/90 dark:text-background",
        link: "h-auto! border-0 px-0! text-brand-text underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-7.5 px-2.5 text-button",
        default: "h-8.5 px-3 text-button",
        lg: "h-10 px-4 text-button-lg",
        xl: "h-12 rounded-[10px] px-5 text-button-lg [&_svg:not([class*='size-'])]:size-4.5",
        icon: "size-8.5",
        "icon-sm": "size-7.5",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    /**
     * Shows a spinner in place of the leading icon and disables the button.
     * Children stay rendered, so the width doesn't change.
     */
    loading?: boolean
  }

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      disabled={asChild ? undefined : disabled || loading}
      className={cn(
        buttonVariants({ variant, size, className }),
        loading && "[&>svg[data-icon=inline-start]]:hidden"
      )}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
          {children}
        </>
      )}
    </Comp>
  )
}

export { Button, buttonVariants }
