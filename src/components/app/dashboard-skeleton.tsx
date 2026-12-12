import { AnalysesTableSkeleton } from "@/components/app/analyses-table";
import { KpiCardSkeleton } from "@/components/app/kpi-card";
import { Skeleton } from "@/components/ui/skeleton";

/** Matches the final dashboard layout: 4 KPI tiles, the chart row and a 5-row table. */
export function DashboardSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCardSkeleton />
        <KpiCardSkeleton />
        <KpiCardSkeleton />
        <KpiCardSkeleton />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-64 rounded-card lg:col-span-2" />
        <Skeleton className="h-64 rounded-card" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-5.5 w-36" />
        <div className="overflow-hidden rounded-card border bg-card">
          <AnalysesTableSkeleton rows={5} />
        </div>
      </div>
    </div>
  );
}
