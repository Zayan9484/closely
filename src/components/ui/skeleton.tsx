import { cn } from "@/lib/utils"

/** Muted placeholder with a gentle pulse. Shape it like the real content. */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="skeleton" className={cn("animate-pulse rounded-badge bg-muted", className)} {...props} />
}

export { Skeleton }
