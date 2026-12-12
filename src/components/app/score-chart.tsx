"use client";

import Link from "next/link";
import { useState } from "react";

import type { AnalysisSummary } from "@/lib/data/types";
import { cn } from "@/lib/utils";

/**
 * Grouped columns for recent completed analyses: customer interest (teal)
 * and call score (indigo), both 0–100 on one axis. Each group links to its
 * report. Colors are the validated --chart-* tokens.
 */
export function RecentScoresChart({ analyses }: { analyses: AnalysisSummary[] }) {
  const [active, setActive] = useState<string | null>(null);
  const items = analyses.filter((a) => a.status === "completed" && a.interestScore !== null).slice(0, 8).reverse();
  if (!items.length) return null;
  const height = 160;
  const hasCall = items.some((a) => a.callScore !== null);

  return (
    <figure>
      <div className="flex gap-3">
        <div className="flex w-7 shrink-0 flex-col justify-between text-right text-caption text-muted-foreground" style={{ height }} aria-hidden="true">
          <span>100</span>
          <span>50</span>
          <span>0</span>
        </div>
        <div className="relative min-w-0 flex-1" style={{ height }}>
          {[0, 50, 100].map((v) => (
            <div key={v} className={cn("absolute inset-x-0 border-t", v === 0 && "border-foreground/25")} style={{ bottom: `${v}%` }} aria-hidden="true" />
          ))}
          <div className="absolute inset-0 flex items-end gap-2 px-1">
            {items.map((a) => (
              <Link
                key={a.id}
                href={`/analyses/${a.id}`}
                className="group relative flex h-full flex-1 items-end justify-center gap-0.5 rounded-badge outline-hidden focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring"
                onMouseEnter={() => setActive(a.id)}
                onMouseLeave={() => setActive((x) => (x === a.id ? null : x))}
                onFocus={() => setActive(a.id)}
                onBlur={() => setActive((x) => (x === a.id ? null : x))}
                aria-label={`${a.title}: interest ${a.interestScore}${a.callScore !== null ? `, call score ${a.callScore}` : ""}`}
              >
                <span
                  className={cn("w-full max-w-5 rounded-t-[4px] bg-chart-customer transition-opacity duration-150", active && active !== a.id && "opacity-40")}
                  style={{ height: `${a.interestScore}%` }}
                />
                {hasCall && (
                  <span
                    className={cn("w-full max-w-5 rounded-t-[4px] bg-chart-rep transition-opacity duration-150", active && active !== a.id && "opacity-40")}
                    style={{ height: `${a.callScore ?? 0}%` }}
                  />
                )}
                {active === a.id && (
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute bottom-[calc(100%+0.5rem)] left-1/2 z-20 w-max max-w-56 -translate-x-1/2 rounded-control border bg-popover px-2.5 py-1.5 text-left text-meta text-popover-foreground shadow-popover"
                  >
                    <span className="block text-label text-foreground">{a.title}</span>
                    <span className="block text-muted-foreground tabular">
                      Interest {a.interestScore}
                      {a.callScore !== null && ` · Call score ${a.callScore}`}
                    </span>
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-2 flex gap-3" aria-hidden="true">
        <div className="w-7 shrink-0" />
        <div className="flex min-w-0 flex-1 gap-2 px-1">
          {items.map((a) => (
            <p key={a.id} className="min-w-0 flex-1 truncate text-center text-caption text-muted-foreground" title={a.title}>
              {a.prospectCompany ?? a.title}
            </p>
          ))}
        </div>
      </div>
      <figcaption className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
        <span className="inline-flex items-center gap-1.5 text-meta text-muted-foreground">
          <span className="size-2.5 rounded-[3px] bg-chart-customer" aria-hidden="true" />
          Customer interest
        </span>
        {hasCall && (
          <span className="inline-flex items-center gap-1.5 text-meta text-muted-foreground">
            <span className="size-2.5 rounded-[3px] bg-chart-rep" aria-hidden="true" />
            Call score
          </span>
        )}
      </figcaption>
    </figure>
  );
}
