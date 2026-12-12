import { AnalysesTableSkeleton } from "@/components/app/analyses-table";
import { KpiCardSkeleton } from "@/components/app/kpi-card";
import { Skeleton } from "@/components/ui/skeleton";

/** Matches the final dashboard layout: 3 KPI tiles + a 5-row table. */
export function DashboardSkeleton() {
  return (
    <div className="space-y-10" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCardSkeleton />
        <KpiCardSkeleton />
        <KpiCardSkeleton />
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
