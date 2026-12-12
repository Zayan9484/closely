export default function AppLoading() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="h-5 w-80 max-w-full animate-pulse rounded bg-muted" />
      </div>
      <div className="h-80 animate-pulse rounded-card border bg-card" />
    </div>
  );
}
