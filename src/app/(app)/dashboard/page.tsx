import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FileText, Gauge, Plus, TrendingUp } from "lucide-react";

import { AnalysesTable } from "@/components/app/analyses-table";
import { DashboardSkeleton } from "@/components/app/dashboard-skeleton";
import { EmptyState } from "@/components/app/empty-state";
import { KpiCard } from "@/components/app/kpi-card";
import { PageHeader } from "@/components/app/page-header";
import { UsageBar } from "@/components/app/usage-meter";
import { InterestBadge } from "@/components/report/interest-badge";
import { Button } from "@/components/ui/button";
import { getDashboardStats } from "@/lib/data";
import { formatShortDate } from "@/lib/dates";
import { isPreviewMode } from "@/lib/preview";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description="Your sales conversations this month"
        actions={
          <Button asChild>
            <Link href="/analyses/new">
              <Plus data-icon="inline-start" />
              New analysis
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function DashboardContent({ searchParams }: { searchParams: PageProps<"/dashboard">["searchParams"] }) {
  const params = await searchParams;
  // `?empty=1` shows the zero-data state in preview mode.
  const empty = isPreviewMode() && params.empty === "1";
  const stats = await getDashboardStats({ empty });
  const { usage } = stats;
  const remaining = Math.max(usage.limit - usage.used, 0);

  return (
    <>
      <section aria-label="This month" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard
          label="Analyses this month"
          icon={FileText}
          value={
            <span>
              {usage.used}
              <span className="text-body font-normal text-muted-foreground"> / {usage.limit}</span>
            </span>
          }
          context={`${remaining} remaining · resets ${formatShortDate(usage.resetsAt)}`}
        >
          <UsageBar used={usage.used} limit={usage.limit} className="mt-3" />
        </KpiCard>
        <KpiCard
          label="Buying signals"
          icon={TrendingUp}
          value={stats.buyingSignals ?? "—"}
          context={
            stats.analysesThisMonth
              ? `across ${stats.analysesThisMonth} ${stats.analysesThisMonth === 1 ? "analysis" : "analyses"}`
              : "No analyses this month yet"
          }
        />
        <KpiCard
          label="Avg. customer interest"
          icon={Gauge}
          className="sm:col-span-2 lg:col-span-1"
          value={
            stats.avgInterest === null ? (
              "—"
            ) : (
              <>
                <span>
                  {stats.avgInterest}
                  <span className="text-body font-normal text-muted-foreground">/100</span>
                </span>
                <InterestBadge score={stats.avgInterest} />
              </>
            )
          }
          context={stats.avgInterest === null ? "Scored 0–100 for each analysis" : "Completed analyses this month"}
        />
      </section>

      <section aria-labelledby="recent-heading" className="overflow-hidden rounded-card border bg-card">
        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <h2 id="recent-heading" className="text-subheading text-foreground">
            Recent analyses
          </h2>
          {stats.recent.length > 0 && (
            <Link
              href="/analyses"
              className="rounded-badge text-label text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              View all
            </Link>
          )}
        </div>
        {stats.recent.length > 0 ? (
          <div className="border-t">
            <AnalysesTable analyses={stats.recent} caption="Recent analyses" />
          </div>
        ) : (
          <EmptyState
            icon={FileText}
            className="border-t py-14"
            title="Analyze your first sales conversation"
            description="Paste a call transcript and Closely surfaces buying signals, objections and missed opportunities, each backed by quotes from the conversation."
          >
            <Button asChild>
              <Link href="/analyses/new">
                <Plus data-icon="inline-start" />
                New analysis
              </Link>
            </Button>
          </EmptyState>
        )}
      </section>
    </>
  );
}
