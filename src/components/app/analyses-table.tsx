import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { InterestBadge } from "@/components/report/interest-badge";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/dates";
import type { AnalysisSummary } from "@/lib/data/types";
import { cn } from "@/lib/utils";

/**
 * Analyses list: a table from 768px, a stacked list below. Whole rows link to
 * the report; `rowMenu` renders per-row actions outside the link.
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
  const cols = "grid grid-cols-[minmax(0,1fr)_7.5rem_9.5rem_4.5rem_1.25rem] items-center gap-4";

  return (
    <div className="text-body">
      <div aria-hidden="true" className="hidden border-b bg-muted/50 md:block">
        <div className={cn(cols, "h-9 px-5 text-caption text-muted-foreground", rowMenu && "pr-[4.25rem]")}>
          <span>Conversation</span>
          <span>Date</span>
          <span>Interest</span>
          <span className="text-right">Signals</span>
          <span />
        </div>
      </div>

      <ul aria-label={caption ?? "Analyses"} className="divide-y">
        {analyses.map((a) => (
          <li key={a.id} className="group/row relative flex items-stretch">
            <Link
              href={`/analyses/${a.id}`}
              className="block min-w-0 flex-1 transition-colors duration-150 ease-out outline-none hover:bg-accent focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:ring-inset"
            >
              {/* Tablet and up */}
              <div className={cn(cols, "hidden min-h-13 px-5 py-2 md:grid")}>
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{a.title}</p>
                  {a.prospectCompany && <p className="truncate text-meta text-muted-foreground">{a.prospectCompany}</p>}
                </div>
                <span className="text-meta text-muted-foreground tabular">{formatDate(a.createdAt)}</span>
                <span className="flex items-center gap-2">
                  <StatusOrInterest analysis={a} />
                </span>
                <span className="text-right text-foreground tabular">
                  {a.status === "completed" ? a.buyingSignalCount : "—"}
                </span>
                <ChevronRight className="size-4 text-subtle-foreground" aria-hidden="true" />
              </div>

              {/* Mobile */}
              <div className="flex items-start justify-between gap-3 px-4 py-3 md:hidden">
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{a.title}</p>
                  {a.prospectCompany && <p className="truncate text-meta text-muted-foreground">{a.prospectCompany}</p>}
                  <p className="mt-0.5 text-meta text-muted-foreground tabular">{formatDate(a.createdAt)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2 pt-0.5">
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
  if (a.status === "processing") return <Badge variant="neutral">Processing</Badge>;
  if (a.status === "failed") return <Badge variant="danger">Failed</Badge>;
  if (a.interestScore === null) return <span className="text-muted-foreground">—</span>;
  return (
    <>
      <InterestBadge score={a.interestScore} />
      <span className="text-meta text-muted-foreground tabular">{a.interestScore}</span>
    </>
  );
}

export function AnalysesTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-hidden="true">
      <div className="hidden h-9 border-b bg-muted/50 md:block" />
      <div className="divide-y">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex h-13 items-center gap-4 px-5">
            <div className="h-4 flex-1 animate-pulse rounded bg-muted" />
            <div className="hidden h-4 w-24 animate-pulse rounded bg-muted md:block" />
            <div className="hidden h-4 w-28 animate-pulse rounded bg-muted md:block" />
            <div className="h-4 w-10 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
