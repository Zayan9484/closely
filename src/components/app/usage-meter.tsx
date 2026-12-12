import { Skeleton } from "@/components/ui/skeleton";
import type { UsageSummary } from "@/lib/data/types";
import { cn } from "@/lib/utils";

/** Thin usage bar: muted track, brand fill. 3px in the sidebar, 4px elsewhere. */
export function UsageBar({
  used,
  limit,
  thin = false,
  className,
}: {
  used: number;
  limit: number;
  thin?: boolean;
  className?: string;
}) {
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
  return (
    <div
      className={cn("overflow-hidden rounded-xs bg-muted", thin ? "h-[3px]" : "h-1", className)}
      role="progressbar"
      aria-label="Analyses used this month"
      aria-valuemin={0}
      aria-valuemax={limit}
      aria-valuenow={used}
    >
      <div className="h-full rounded-xs bg-brand transition-[width] duration-300 ease-out" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Sidebar usage line: "2 of 3 analyses this month" + 3px bar. */
export function UsageMeter({ usage, className }: { usage: UsageSummary; className?: string }) {
  return (
    <div className={cn("px-2.5", className)}>
      <p className="text-meta text-muted-foreground tabular">
        {usage.used} of {usage.limit} analyses this month
      </p>
      <UsageBar used={usage.used} limit={usage.limit} thin className="mt-2" />
    </div>
  );
}

export function UsageMeterSkeleton() {
  return (
    <div className="space-y-2 px-2.5" aria-hidden="true">
      <Skeleton className="h-4.5 w-40" />
      <Skeleton className="h-[3px]" />
    </div>
  );
}
