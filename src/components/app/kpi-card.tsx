import type { LucideIcon } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** KPI tile: icon + label → metric value → one context line. */
export function KpiCard({
  icon: Icon,
  iconClassName,
  label,
  value,
  context,
  children,
  className,
}: {
  icon?: LucideIcon;
  iconClassName?: string;
  label: string;
  value: React.ReactNode;
  context?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-card border bg-card p-5", className)}>
      <p className="flex items-center gap-2 text-meta text-muted-foreground">
        {Icon && (
          <span className={cn("flex size-7 items-center justify-center rounded-control bg-muted text-foreground", iconClassName)} aria-hidden="true">
            <Icon className="size-4" />
          </span>
        )}
        {label}
      </p>
      <div className="mt-3 flex items-baseline gap-2 text-metric text-foreground">{value}</div>
      {children}
      {context && <p className="mt-2 text-meta text-muted-foreground">{context}</p>}
    </div>
  );
}

export function KpiCardSkeleton() {
  return (
    <div className="rounded-card border bg-card p-5" aria-hidden="true">
      <Skeleton className="h-7 w-36" />
      <Skeleton className="mt-3 h-7 w-16" />
      <Skeleton className="mt-3 h-4.5 w-40" />
    </div>
  );
}
