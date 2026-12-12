import Link from "next/link";

import { InterestBadge } from "@/components/report/interest-badge";
import { DotLabel } from "@/components/ui/dot";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/dates";
import type { AnalysisSummary } from "@/lib/data/types";
import { cn } from "@/lib/utils";

/**
 * Analyses list. Sits flush inside its card: a 36px caption header on the
 * muted background, 48px rows with 1px dividers. A table from 768px, a
 * stacked list below. Whole rows link to the report; `rowMenu` renders
 * per-row actions outside the link.
 */
export function AnalysesTable({
  analyses,
  caption,
  rowMenu,
}: {
  analyses: AnalysisSummary[];
  caption?: string;
  rowMenu?: (a: AnalysisSummary) => React.ReactNode;
}) {
  const cols = "grid grid-cols-[minmax(0,1fr)_6.5rem_8rem_5.5rem_4rem] items-center gap-5";

  return (
    <div className="text-body">
      <div aria-hidden="true" className="hidden border-b bg-muted md:block">
        <div className={cn(cols, "h-9 px-5 text-caption text-muted-foreground", rowMenu && "pr-14")}>
          <span>Conversation</span>
          <span>Date</span>
          <span>Interest</span>
          <span>Call score</span>
          <span className="text-right">Signals</span>
        </div>
      </div>

      <ul aria-label={caption ?? "Analyses"} className="divide-y">
        {analyses.map((a) => (
          <li key={a.id} className="flex items-stretch">
            <Link
              href={`/analyses/${a.id}`}
              className="block min-w-0 flex-1 transition-colors duration-150 ease-out outline-hidden hover:bg-accent focus-visible:bg-accent focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring"
            >
              <div className={cn(cols, "hidden min-h-12 px-5 py-2 md:grid")}>
                <div className="min-w-0">
                  <p className="truncate text-body text-foreground">{a.title}</p>
                  {a.prospectCompany && <p className="truncate text-meta text-muted-foreground">{a.prospectCompany}</p>}
                </div>
                <span className="text-meta text-muted-foreground tabular">{formatDate(a.createdAt)}</span>
                <StatusOrInterest analysis={a} />
                <CallScore value={a.status === "completed" ? a.callScore : null} />
                <span className="text-right text-body text-foreground tabular">
                  {a.status === "completed" ? a.buyingSignalCount : "—"}
                </span>
              </div>

              <div className="flex items-start justify-between gap-3 px-4 py-3 md:hidden">
                <div className="min-w-0">
                  <p className="truncate text-body text-foreground">{a.title}</p>
                  <p className="truncate text-meta text-muted-foreground">
                    {[a.prospectCompany, formatDate(a.createdAt)].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="shrink-0 pt-0.5">
                  <StatusOrInterest analysis={a} />
                </div>
              </div>
            </Link>
            {rowMenu && <div className="flex items-center pr-3 pl-1">{rowMenu(a)}</div>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function StatusOrInterest({ analysis: a }: { analysis: AnalysisSummary }) {
  if (a.status === "processing") return <DotLabel tone="neutral" className="text-muted-foreground">Processing</DotLabel>;
  if (a.status === "failed") return <DotLabel tone="danger" className="text-destructive-text">Failed</DotLabel>;
  if (a.interestScore === null) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="inline-flex items-center gap-2">
      <span className="text-body text-foreground tabular">{a.interestScore}</span>
      <InterestBadge score={a.interestScore} />
    </span>
  );
}

function CallScore({ value }: { value: number | null }) {
  if (value === null) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="flex items-center gap-2">
      <span className="text-body text-foreground tabular">{value}</span>
      <span className="h-1 w-8 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <span className="block h-full bg-chart-rep" style={{ width: `${value}%` }} />
      </span>
    </span>
  );
}

export function AnalysesTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-hidden="true">
      <div className="hidden h-9 border-b bg-muted md:block" />
      <div className="divide-y">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex h-12 items-center gap-6 px-5">
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="hidden h-4 w-20 md:block" />
            <Skeleton className="hidden h-4 w-24 md:block" />
            <Skeleton className="h-4 w-8" />
          </div>
        ))}
      </div>
    </div>
  );
}
