import { Skeleton } from "@/components/ui/skeleton";

export default function AppLoading() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4.5 w-80 max-w-full" />
      </div>
      <Skeleton className="h-80 rounded-card" />
    </div>
  );
}
