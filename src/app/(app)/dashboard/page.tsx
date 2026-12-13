import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Award, BarChart3, ChevronRight, FileText, Gauge, History, MessagesSquare, Plus, Sparkles, SquarePen, TrendingUp, Zap } from "lucide-react";

import { AnalysesTable } from "@/components/app/analyses-table";
import { DashboardSkeleton } from "@/components/app/dashboard-skeleton";
import { EmptyState } from "@/components/app/empty-state";
import { KpiCard } from "@/components/app/kpi-card";
import { RecentScoresChart } from "@/components/app/score-chart";
import { UsageBar } from "@/components/app/usage-meter";
import { IconTile } from "@/components/marketing/mock";
import { InterestBadge } from "@/components/report/interest-badge";
import { Button } from "@/components/ui/button";
import { getDashboardStats, getViewer } from "@/lib/data";
import { formatShortDate } from "@/lib/dates";
import { isPreviewMode } from "@/lib/preview";

import meshDark from "../../../../public/images/brand-mesh-dark.jpg";
import meshLight from "../../../../public/images/brand-mesh-light.jpg";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}

const quickActions = [
  { href: "/analyses/new", icon: SquarePen, tone: "brand", label: "Analyze a conversation", hint: "Paste a call transcript" },
  { href: "/analyses/new?sample=cloud-migration-discovery", icon: Sparkles, tone: "violet", label: "Try a sample transcript", hint: "Fictional, ready to run" },
  { href: "/analyses", icon: History, tone: "sky", label: "Browse all analyses", hint: "History and reports" },
] as const;

async function DashboardContent({ searchParams }: { searchParams: PageProps<"/dashboard">["searchParams"] }) {
  const params = await searchParams;
  // `?empty=1` shows the zero-data state in preview mode.
  const empty = isPreviewMode() && params.empty === "1";
  const [stats, viewer] = await Promise.all([getDashboardStats({ empty }), getViewer()]);
  const { usage } = stats;
  const remaining = Math.max(usage.limit - usage.used, 0);
  // Accounts without a name fall back to their email as the name; greet those without one.
  const firstName = isPreviewMode() || viewer.name.includes("@") ? "" : viewer.name.trim().split(/\s+/)[0];

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-panel border bg-card p-6 shadow-card sm:p-8">
        <Image src={meshLight} alt="" fill placeholder="blur" sizes="(min-width: 1024px) 1100px, 100vw" className="pointer-events-none object-cover opacity-90 dark:hidden" />
        <Image src={meshDark} alt="" fill placeholder="blur" sizes="(min-width: 1024px) 1100px, 100vw" className="pointer-events-none hidden object-cover opacity-80 dark:block" />
        <div className="pointer-events-none absolute inset-0 bg-dots opacity-50 [mask-image:linear-gradient(to_left,black,transparent_60%)]" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <h1 className="text-title text-foreground">{firstName ? `Welcome back, ${firstName}` : "Welcome back"}</h1>
            <p className="mt-1.5 max-w-xl text-prose text-muted-foreground">
              {stats.analysesThisMonth
                ? `You've analyzed ${stats.analysesThisMonth} ${stats.analysesThisMonth === 1 ? "conversation" : "conversations"} this month. ${remaining} ${remaining === 1 ? "analysis" : "analyses"} left until ${formatShortDate(usage.resetsAt)}.`
                : `Analyze your first conversation of the month. You have ${remaining} ${remaining === 1 ? "analysis" : "analyses"} available.`}
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <Button asChild variant="secondary" size="lg">
              <Link href="/analyses/new?sample=cloud-migration-discovery">
                <Sparkles data-icon="inline-start" />
                Try a sample
              </Link>
            </Button>
            <Button asChild size="lg" className="lg:hidden">
              <Link href="/analyses/new">
                <Plus data-icon="inline-start" />
                New analysis
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section aria-label="This month" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={FileText}
          tone="brand"
          label="Analyses this month"
          value={
            <span>
              {usage.used}
              <span className="text-heading text-muted-foreground"> / {usage.limit}</span>
            </span>
          }
          meter={{ value: usage.limit ? (usage.used / usage.limit) * 100 : 0, label: "Share of this month's analyses used" }}
          context={`${remaining} remaining · resets ${formatShortDate(usage.resetsAt)}`}
        >
          <UsageBar used={usage.used} limit={usage.limit} className="mt-4" />
        </KpiCard>
        <KpiCard
          icon={TrendingUp}
          tone="success"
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
          tone="sky"
          label="Avg. customer interest"
          value={
            stats.avgInterest === null ? (
              "—"
            ) : (
              <>
                <span>
                  {stats.avgInterest}
                  <span className="text-heading text-muted-foreground">/100</span>
                </span>
                <InterestBadge score={stats.avgInterest} />
              </>
            )
          }
          meter={stats.avgInterest === null ? null : { value: stats.avgInterest, label: "Average customer interest" }}
          context={stats.avgInterest === null ? "Scored 0–100 for each analysis" : "Completed analyses this month"}
        />
        <KpiCard
          icon={Award}
          tone="violet"
          label="Avg. call score"
          value={
            stats.avgCallScore === null ? (
              "—"
            ) : (
              <span>
                {stats.avgCallScore}
                <span className="text-heading text-muted-foreground">/100</span>
              </span>
            )
          }
          meter={stats.avgCallScore === null ? null : { value: stats.avgCallScore, label: "Average call score" }}
          context={stats.avgCallScore === null ? "How well each call was run" : "Five sales skills, scored per call"}
        />
      </section>

      {stats.recent.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-3">
          <section aria-labelledby="scores-heading" className="rounded-card border bg-card p-6 shadow-card lg:col-span-2">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="scores-heading" className="text-heading text-foreground">
                  Recent conversations
                </h2>
                <p className="mt-0.5 text-meta text-muted-foreground">Interest and call score for your latest analyses.</p>
              </div>
              <span className="flex size-9 items-center justify-center rounded-control bg-muted text-muted-foreground" aria-hidden="true">
                <BarChart3 className="size-[18px]" />
              </span>
            </div>
            <div className="mt-6">
              <RecentScoresChart analyses={stats.recent} />
            </div>
          </section>
          <section aria-labelledby="start-heading" className="flex flex-col rounded-card border bg-card p-6 shadow-card">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="start-heading" className="text-heading text-foreground">
                  Quick actions
                </h2>
                <p className="mt-0.5 text-meta text-muted-foreground">Jump back into your work.</p>
              </div>
              <span className="flex size-9 items-center justify-center rounded-control bg-muted text-muted-foreground" aria-hidden="true">
                <Zap className="size-[18px]" />
              </span>
            </div>
            <ul className="mt-5 space-y-2">
              {quickActions.map((x) => (
                <li key={x.href}>
                  <Link
                    href={x.href}
                    className="group flex items-center gap-3 rounded-card border bg-background p-3 transition-[border-color,box-shadow,background-color] duration-150 ease-out outline-hidden hover:border-border-strong hover:bg-card hover:shadow-card focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring"
                  >
                    <IconTile icon={x.icon} tone={x.tone} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-subheading text-foreground">{x.label}</span>
                      <span className="block text-meta text-muted-foreground">{x.hint}</span>
                    </span>
                    <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      <section aria-labelledby="recent-heading" className="overflow-hidden rounded-card border bg-card shadow-card">
        <div className="flex items-center justify-between gap-4 border-b px-6 py-4">
          <div>
            <h2 id="recent-heading" className="text-heading text-foreground">
              Recent analyses
            </h2>
            <p className="mt-0.5 text-meta text-muted-foreground">Your latest conversations, newest first.</p>
          </div>
          {stats.recent.length > 0 && (
            <Button asChild variant="secondary" size="sm">
              <Link href="/analyses">
                View all
                <ArrowRight data-icon="inline-end" />
              </Link>
            </Button>
          )}
        </div>
        {stats.recent.length > 0 ? (
          <AnalysesTable analyses={stats.recent} caption="Recent analyses" />
        ) : (
          <EmptyState
            icon={MessagesSquare}
            className="py-16"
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
      </section>
    </div>
  );
}
