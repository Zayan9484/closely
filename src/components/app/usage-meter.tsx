import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import type { UsageSummary } from "@/lib/data/types";
import { getPlan } from "@/lib/plans";
import { cn } from "@/lib/utils";

/** Usage bar: muted track, brand fill. */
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
      className={cn("overflow-hidden rounded-full bg-muted", thin ? "h-1.5" : "h-2", className)}
      role="progressbar"
      aria-label="Analyses used this month"
      aria-valuemin={0}
      aria-valuemax={limit}
      aria-valuenow={used}
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-brand to-brand-text transition-[width] duration-300 ease-out"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** Sidebar usage card: plan, "2 of 3 analyses", bar and a link to billing. */
export function UsageMeter({ usage, className }: { usage: UsageSummary; className?: string }) {
  const plan = getPlan(usage.planId);
  return (
    <div className={cn("rounded-card border bg-background p-3.5", className)}>
      <div className="flex items-center justify-between">
        <p className="text-label text-foreground">{plan.name} plan</p>
        <Link
          href="/billing"
          className="inline-flex items-center gap-0.5 rounded-badge text-caption text-brand-text outline-hidden hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring"
        >
          Plans
          <ArrowUpRight className="size-3" aria-hidden="true" />
        </Link>
      </div>
      <p className="mt-1 text-caption text-muted-foreground tabular">
        {usage.used} of {usage.limit} analyses this month
      </p>
      <UsageBar used={usage.used} limit={usage.limit} thin className="mt-2.5" />
    </div>
  );
}

export function UsageMeterSkeleton() {
  return (
    <div className="space-y-2 rounded-card border bg-background p-3.5" aria-hidden="true">
      <Skeleton className="h-4.5 w-24" />
      <Skeleton className="h-4 w-36" />
      <Skeleton className="h-1.5" />
    </div>
  );
}
