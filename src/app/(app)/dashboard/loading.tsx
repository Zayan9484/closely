import { DashboardSkeleton } from "@/components/app/dashboard-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-4.5 w-64" />
      </div>
      <DashboardSkeleton />
    </div>
  );
}
