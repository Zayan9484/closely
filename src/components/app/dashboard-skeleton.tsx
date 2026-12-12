import { AnalysesTableSkeleton } from "@/components/app/analyses-table";
import { KpiCardSkeleton } from "@/components/app/kpi-card";

/** Matches the final dashboard layout: 3 KPI cards + a 5-row table. */
export function DashboardSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCardSkeleton />
        <KpiCardSkeleton />
        <KpiCardSkeleton />
      </div>
      <div className="overflow-hidden rounded-card border bg-card">
        <div className="px-5 py-4">
          <div className="h-5 w-36 animate-pulse rounded bg-muted" />
        </div>
        <div className="border-t">
          <AnalysesTableSkeleton rows={5} />
        </div>
      </div>
    </div>
  );
}
