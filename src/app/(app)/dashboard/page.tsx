import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Award, BarChart3, ChevronRight, FileText, Gauge, History, MessagesSquare, Plus, Sparkles, SquarePen, TrendingUp, Zap } from "lucide-react";

import { AnalysesTable } from "@/components/app/analyses-table";
import { DashboardSkeleton } from "@/components/app/dashboard-skeleton";
import { EmptyState } from "@/components/app/empty-state";
import { KpiCard } from "@/components/app/kpi-card";
import { PageHeader } from "@/components/app/page-header";
import { RecentScoresChart } from "@/components/app/score-chart";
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
    <div className="space-y-8">
      <section aria-label="This month" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={FileText}
          label="Analyses this month"
          value={
            <span>
              {usage.used}
              <span className="text-meta text-muted-foreground"> / {usage.limit}</span>
            </span>
          }
          context={`${remaining} remaining · resets ${formatShortDate(usage.resetsAt)}`}
        >
          <UsageBar used={usage.used} limit={usage.limit} className="mt-3" />
        </KpiCard>
        <KpiCard
          icon={TrendingUp}
          iconClassName="bg-success-subtle text-success"
          label="Buying signals"
          value={stats.buyingSignals ?? "—"}
          context={
            stats.analysesThisMonth
              ? `Across ${stats.analysesThisMonth} ${stats.analysesThisMonth === 1 ? "analysis" : "analyses"}`
              : "No analyses this month yet"
          }
        />
        <KpiCard
          icon={Gauge}
          iconClassName="bg-brand-subtle text-brand-text"
          label="Avg. customer interest"
          value={
            stats.avgInterest === null ? (
              "—"
            ) : (
              <>
                <span>
                  {stats.avgInterest}
                  <span className="text-meta text-muted-foreground">/100</span>
                </span>
                <InterestBadge score={stats.avgInterest} />
              </>
            )
          }
          context={stats.avgInterest === null ? "Scored 0–100 for each analysis" : "Completed analyses this month"}
        />
        <KpiCard
          icon={Award}
          iconClassName="text-chart-rep"
          label="Avg. call score"
          value={
            stats.avgCallScore === null ? (
              "—"
            ) : (
              <span>
                {stats.avgCallScore}
                <span className="text-meta text-muted-foreground">/100</span>
              </span>
            )
          }
          context={stats.avgCallScore === null ? "How well each call was run" : "Five sales skills, scored per call"}
        />
      </section>

      {stats.recent.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-3">
          <section aria-labelledby="scores-heading" className="rounded-card border bg-card p-5 lg:col-span-2">
            <h2 id="scores-heading" className="flex items-center gap-2 text-subheading text-foreground">
              <BarChart3 className="size-4 text-muted-foreground" aria-hidden="true" />
              Recent conversations
            </h2>
            <p className="mt-1 text-meta text-muted-foreground">Interest and call score for your latest analyses. Select a column to open its report.</p>
            <div className="mt-5">
              <RecentScoresChart analyses={stats.recent} />
            </div>
          </section>
          <section aria-labelledby="start-heading" className="rounded-card border bg-card p-5">
            <h2 id="start-heading" className="flex items-center gap-2 text-subheading text-foreground">
              <Zap className="size-4 text-muted-foreground" aria-hidden="true" />
              Quick actions
            </h2>
            <ul className="mt-3 space-y-1">
              {[
                { href: "/analyses/new", icon: SquarePen, label: "Analyze a conversation", hint: "Paste a transcript" },
                { href: "/analyses/new?sample=cloud-migration-discovery", icon: Sparkles, label: "Try a sample transcript", hint: "Fictional, ready to run" },
                { href: "/analyses", icon: History, label: "Browse all analyses", hint: "History and reports" },
              ].map((x) => (
                <li key={x.href}>
                  <Link
                    href={x.href}
                    className="flex items-center gap-3 rounded-control px-2 py-2.5 transition-colors duration-150 ease-out outline-hidden hover:bg-accent focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring"
                  >
                    <span className="flex size-8 items-center justify-center rounded-control border bg-background" aria-hidden="true">
                      <x.icon className="size-4 text-foreground" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-body text-foreground">{x.label}</span>
                      <span className="block text-meta text-muted-foreground">{x.hint}</span>
                    </span>
                    <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      <section aria-labelledby="recent-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 id="recent-heading" className="flex items-center gap-2 text-heading text-foreground">
            <History className="size-4 text-muted-foreground" aria-hidden="true" />
            Recent analyses
          </h2>
          {stats.recent.length > 0 && (
            <Button asChild variant="link" size="sm">
              <Link href="/analyses">View all</Link>
            </Button>
          )}
        </div>
        <div className="overflow-hidden rounded-card border bg-card">
          {stats.recent.length > 0 ? (
            <AnalysesTable analyses={stats.recent} caption="Recent analyses" />
          ) : (
            <EmptyState
              icon={MessagesSquare}
              className="py-14"
              title="Analyze your first sales conversation"
              description="Paste a call transcript. Closely scores the call, maps the customer's sentiment, qualifies the deal and surfaces signals, objections and risks, each backed by quotes."
            >
              <Button asChild>
                <Link href="/analyses/new">
                  <Plus data-icon="inline-start" />
                  New analysis
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/analyses/new?sample=cloud-migration-discovery">Try a sample</Link>
              </Button>
            </EmptyState>
          )}
        </div>
      </section>
    </div>
  );
}
