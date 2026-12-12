import { cn } from "@/lib/utils"

export type DotTone = "neutral" | "foreground" | "brand" | "success" | "warning" | "danger"

const tones: Record<DotTone, string> = {
  neutral: "bg-muted-foreground border-muted-foreground",
  foreground: "bg-foreground border-foreground",
  brand: "bg-brand border-brand",
  success: "bg-success border-success",
  warning: "bg-warning border-warning",
  danger: "bg-destructive border-destructive",
}

/** 6px status dot. Prefer text + dot over filled pills. `hollow` draws an outline only. */
export function Dot({ tone = "neutral", hollow = false, className }: { tone?: DotTone; hollow?: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-1.5 shrink-0 rounded-full border", tones[tone], hollow && "bg-transparent", className)}
    />
  )
}

/** Dot + label on one line, e.g. "● High". */
export function DotLabel({
  tone,
  hollow,
  children,
  className,
}: {
  tone?: DotTone
  hollow?: boolean
  children: React.ReactNode
  className?: string
}) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-caption", className)}>
      <Dot tone={tone} hollow={hollow} />
      {children}
    </span>
  )
}
