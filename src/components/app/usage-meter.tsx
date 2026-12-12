import { formatShortDate } from "@/lib/dates";
import type { UsageSummary } from "@/lib/data/types";
import { cn } from "@/lib/utils";

/** Thin 4px usage bar used by the sidebar and the dashboard usage card. */
export function UsageBar({ used, limit, className }: { used: number; limit: number; className?: string }) {
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
  return (
    <div
      className={cn("h-1 overflow-hidden rounded-full bg-muted", className)}
      role="progressbar"
      aria-label="Analyses used this month"
      aria-valuemin={0}
      aria-valuemax={limit}
      aria-valuenow={used}
    >
      <div className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Compact sidebar meter: "2 of 3 analyses". */
export function UsageMeter({ usage, className }: { usage: UsageSummary; className?: string }) {
  return (
    <div className={cn("px-2.5", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-label text-foreground tabular">
          {usage.used} of {usage.limit} analyses
        </p>
      </div>
      <UsageBar used={usage.used} limit={usage.limit} className="mt-2" />
      <p className="mt-1.5 text-caption font-normal text-muted-foreground">
        Resets {formatShortDate(usage.resetsAt)}
      </p>
    </div>
  );
}

export function UsageMeterSkeleton() {
  return (
    <div className="space-y-2 px-2.5" aria-hidden="true">
      <div className="h-4 w-28 animate-pulse rounded bg-muted" />
      <div className="h-1 rounded-full bg-muted" />
    </div>
  );
}
