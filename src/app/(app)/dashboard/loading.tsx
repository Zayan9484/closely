import { DashboardSkeleton } from "@/components/app/dashboard-skeleton";

export default function DashboardLoading() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <div className="h-8 w-40 animate-pulse rounded bg-muted" />
        <div className="h-5 w-64 animate-pulse rounded bg-muted" />
      </div>
      <DashboardSkeleton />
    </div>
  );
}
