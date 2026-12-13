"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Sparkles } from "lucide-react";

import { CompanyAvatar } from "@/components/app/analyses-table";
import type { AnalysisSummary } from "@/lib/data/types";
import { interestLevel } from "@/lib/interest";
import { cn } from "@/lib/utils";

export type SidebarSample = { id: string; title: string; industry: string };

const rowClass =
  "group flex h-9 min-w-0 items-center gap-2.5 rounded-control px-3 text-label transition-colors duration-150 ease-out outline-hidden focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring";

const interestTone = { low: "text-muted-foreground", medium: "text-warning", high: "text-success" } as const;

/** Right-hand marker: interest score, or the analysis' status while it isn't complete. */
function Marker({ a }: { a: AnalysisSummary }) {
  if (a.status === "processing")
    return (
      <span className="relative flex size-2" aria-label="Processing">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-60" />
        <span className="relative inline-flex size-2 rounded-full bg-brand" />
      </span>
    );
  if (a.status === "failed") return <span className="size-2 rounded-full bg-destructive" aria-label="Failed" />;
  if (a.interestScore === null) return null;
  return (
    <span className={cn("text-caption tabular", interestTone[interestLevel(a.interestScore)])} aria-label={`Interest ${a.interestScore}`}>
      {a.interestScore}
    </span>
  );
}

function RecentList({
  items,
  total,
  samples,
  pathname,
  onNavigate,
}: {
  items: AnalysisSummary[];
  total: number;
  samples: SidebarSample[];
  pathname: string | null;
  onNavigate?: () => void;
}) {
  if (items.length === 0) {
    return (
      <nav aria-label="Sample transcripts">
        <p className="px-3 pb-2 text-eyebrow text-tertiary-foreground">Start with a sample</p>
        <div className="grid grid-cols-1 gap-0.5">
          {samples.map((s) => (
            <Link
              key={s.id}
              href={`/analyses/new?sample=${s.id}`}
              onClick={onNavigate}
              className={cn(rowClass, "h-auto py-2 text-muted-foreground hover:bg-accent hover:text-foreground")}
            >
              <Sparkles className="size-4 shrink-0 text-violet" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block truncate text-foreground">{s.title}</span>
                <span className="block truncate text-caption text-muted-foreground">{s.industry}</span>
              </span>
            </Link>
          ))}
        </div>
      </nav>
    );
  }

  return (
    <nav aria-label="Recent analyses">
      <div className="flex items-center justify-between px-3 pb-2">
        <p className="text-eyebrow text-tertiary-foreground">Recent</p>
        {total > items.length && (
          <Link
            href="/analyses"
            onClick={onNavigate}
            className="inline-flex items-center gap-0.5 rounded-badge text-caption text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring"
          >
            View all {total}
            <ArrowRight className="size-3" aria-hidden="true" />
          </Link>
        )}
      </div>
      <div className="grid grid-cols-1 gap-0.5">
        {items.map((a) => {
          const href = `/analyses/${a.id}`;
          const active = pathname === href;
          return (
            <Link
              key={a.id}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              title={a.prospectCompany ? `${a.title} · ${a.prospectCompany}` : a.title}
              className={cn(
                rowClass,
                active ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <CompanyAvatar name={a.prospectCompany ?? a.title} size="sm" />
              <span className="min-w-0 flex-1 truncate">{a.title}</span>
              <span className="shrink-0">
                <Marker a={a} />
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function RecentWithPathname(props: { items: AnalysisSummary[]; total: number; samples: SidebarSample[]; onNavigate?: () => void }) {
  // usePathname() is request-time data on dynamic routes, hence the Suspense below.
  return <RecentList {...props} pathname={usePathname()} />;
}

/**
 * Sidebar "Recent" section: the latest analyses with their interest score
 * (or status), the open report highlighted. With no analyses yet, the
 * fictional sample transcripts are offered instead.
 */
export function SidebarRecent(props: { items: AnalysisSummary[]; total: number; samples: SidebarSample[]; onNavigate?: () => void }) {
  return (
    <Suspense fallback={<RecentList {...props} pathname={null} />}>
      <RecentWithPathname {...props} />
    </Suspense>
  );
}
