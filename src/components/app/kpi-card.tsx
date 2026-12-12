import type { LucideIcon } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type KpiTone = "brand" | "indigo" | "violet" | "sky" | "success" | "warning";

const toneClasses: Record<KpiTone, string> = {
  brand: "bg-brand-subtle text-brand-text ring-brand-muted",
  indigo: "bg-indigo-subtle text-indigo ring-indigo/15",
  violet: "bg-violet-subtle text-violet ring-violet/15",
  sky: "bg-sky-subtle text-sky ring-sky/15",
  success: "bg-success-subtle text-success ring-success/15",
  warning: "bg-warning-subtle text-warning ring-warning/15",
};

/** KPI tile: label with a tinted icon → large metric → one context line. */
export function KpiCard({
  icon: Icon,
  tone = "brand",
  label,
  value,
  context,
  children,
  className,
}: {
  icon?: LucideIcon;
  tone?: KpiTone;
  label: string;
  value: React.ReactNode;
  context?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden rounded-card border bg-card p-5 shadow-card", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-label text-muted-foreground">{label}</p>
        {Icon && (
          <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-control ring-1 ring-inset", toneClasses[tone])} aria-hidden="true">
            <Icon className="size-[18px]" />
          </span>
        )}
      </div>
      <div className="mt-1 flex items-baseline gap-2 text-metric text-foreground">{value}</div>
      {children}
      {context && <p className="mt-2 text-meta text-muted-foreground">{context}</p>}
    </div>
  );
}

export function KpiCardSkeleton() {
  return (
    <div className="rounded-card border bg-card p-5 shadow-card" aria-hidden="true">
      <div className="flex items-start justify-between">
        <Skeleton className="h-4.5 w-32" />
        <Skeleton className="size-9" />
      </div>
      <Skeleton className="mt-1 h-9 w-20" />
      <Skeleton className="mt-3 h-4.5 w-40" />
    </div>
  );
}
