import { AnalysesTableSkeleton } from "@/components/app/analyses-table";
import { KpiCardSkeleton } from "@/components/app/kpi-card";
import { Skeleton } from "@/components/ui/skeleton";

/** Matches the final dashboard layout: welcome banner, 4 KPI tiles, the chart row and a 5-row table. */
export function DashboardSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading dashboard">
      <Skeleton className="h-36 rounded-panel" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCardSkeleton />
        <KpiCardSkeleton />
        <KpiCardSkeleton />
        <KpiCardSkeleton />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-72 rounded-card lg:col-span-2" />
        <Skeleton className="h-72 rounded-card" />
      </div>
      <div className="overflow-hidden rounded-card border bg-card shadow-card">
        <div className="border-b px-6 py-4">
          <Skeleton className="h-5.5 w-36" />
        </div>
        <AnalysesTableSkeleton rows={5} />
      </div>
    </div>
  );
}
