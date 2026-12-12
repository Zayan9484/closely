import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** KPI tile: label → metric value → one context line. No icons. */
export function KpiCard({
  label,
  value,
  context,
  children,
  className,
}: {
  label: string;
  value: React.ReactNode;
  context?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-card border bg-card p-5", className)}>
      <p className="text-meta text-muted-foreground">{label}</p>
      <div className="mt-2 flex items-baseline gap-2 text-metric text-foreground">{value}</div>
      {children}
      {context && <p className="mt-2 text-meta text-muted-foreground">{context}</p>}
    </div>
  );
}

export function KpiCardSkeleton() {
  return (
    <div className="rounded-card border bg-card p-5" aria-hidden="true">
      <Skeleton className="h-4.5 w-32" />
      <Skeleton className="mt-3 h-7 w-16" />
      <Skeleton className="mt-3 h-4.5 w-40" />
    </div>
  );
}
