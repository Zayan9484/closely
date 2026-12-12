import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** KPI card: label (+16px muted icon) → metric value → context line. Border-only. */
export function KpiCard({
  label,
  icon: Icon,
  value,
  context,
  children,
  className,
}: {
  label: string;
  icon?: LucideIcon;
  value: React.ReactNode;
  context?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-card border bg-card p-5", className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-label text-muted-foreground">{label}</p>
        {Icon && <Icon className="size-4 text-muted-foreground" aria-hidden="true" />}
      </div>
      <div className="mt-2 flex items-center gap-2 text-metric text-foreground tabular">{value}</div>
      {children}
      {context && <p className="mt-2 text-meta text-muted-foreground">{context}</p>}
    </div>
  );
}

export function KpiCardSkeleton() {
  return (
    <div className="rounded-card border bg-card p-5" aria-hidden="true">
      <div className="h-4 w-32 animate-pulse rounded bg-muted" />
      <div className="mt-3 h-7 w-20 animate-pulse rounded bg-muted" />
      <div className="mt-3 h-4 w-40 animate-pulse rounded bg-muted" />
    </div>
  );
}
