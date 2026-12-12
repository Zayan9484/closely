import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FileText, Gauge, Plus, Sparkles, TrendingUp, Zap } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { SampleCard } from "@/components/app/sample-card";
import { SignalBreakdown } from "@/components/app/signal-breakdown";
import { StatCard } from "@/components/app/stat-card";
import { Button } from "@/components/ui/button";
import { getPlan } from "@/config/plans";
import { getPreviewAccount, remainingAnalyses } from "@/lib/account";
import { sampleConversations } from "@/lib/samples";

export const metadata: Metadata = { title: "Dashboard" };

const gettingStarted = [
  {
    title: "Explore a sample conversation",
    body: "See what a report covers using a synthetic call.",
    href: "#samples",
  },
  {
    title: "Analyse one of your own calls",
    body: "Paste a transcript from your recorder or notes.",
    href: "/analyses/new",
  },
  {
    title: "Send the follow-up",
    body: "Use the drafted email while the deal is warm.",
    href: "/analyses",
  },
];

export default function DashboardPage() {
  const account = getPreviewAccount();
  const plan = getPlan(account.planId);
  const remaining = remainingAnalyses(account);
  const hasAnalyses = account.analysesUsed > 0;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description="Your conversations, signals and remaining analyses at a glance."
        actions={
          <Button asChild size="lg">
            <Link href="/analyses/new">
              <Plus data-icon="inline-start" />
              New analysis
            </Link>
          </Button>
        }
      />

      {/* KPIs */}
      <section aria-label="Summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard
          icon={FileText}
          label="Analyses this month"
          value={account.analysesUsed}
          detail={`of ${account.analysesLimit} on the ${plan.name} plan`}
        />
        <StatCard
          icon={Zap}
          label="Analyses remaining"
          value={remaining}
          detail="Resets each billing period"
        />
        <StatCard
          icon={TrendingUp}
          label="Buying signals found"
          value={hasAnalyses ? 0 : "—"}
          detail="Across all analyses"
        />
        <StatCard
          icon={Gauge}
          label="Avg. interest level"
          value="—"
          detail="Needs at least one analysis"
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Recent analyses */}
        <section className="flex flex-col rounded-xl border bg-card shadow-soft lg:col-span-2" aria-labelledby="recent-heading">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <div>
              <h2 id="recent-heading" className="text-sm font-semibold">
                Recent analyses
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Your latest conversation reports</p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/analyses">
                View all
                <ArrowRight data-icon="inline-end" />
              </Link>
            </Button>
          </div>
          <EmptyState
            icon={Sparkles}
            title="No analyses yet"
            description="Paste a sales conversation transcript, or start with one of the synthetic samples below to see a full report."
            className="flex-1 justify-center"
          >
            <Button asChild size="lg">
              <Link href="/analyses/new">Analyse a transcript</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="#samples">Try a sample</Link>
            </Button>
          </EmptyState>
        </section>

        <div className="grid content-start gap-4">
          <section className="rounded-xl border bg-card p-5 shadow-soft" aria-labelledby="start-heading">
            <h2 id="start-heading" className="text-sm font-semibold">
              Getting started
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Three steps to your first report</p>
            <ol className="mt-4 space-y-1">
              {gettingStarted.map((step, i) => (
                <li key={step.title}>
                  <Link
                    href={step.href}
                    className="group flex items-start gap-3 rounded-lg p-2 -mx-2 transition-colors hover:bg-surface"
                  >
                    <span className="flex size-5.5 shrink-0 items-center justify-center rounded-full border bg-card font-mono text-[0.625rem] font-semibold text-muted-foreground tabular">
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[0.8125rem] font-medium group-hover:text-foreground">
                        {step.title}
                      </span>
                      <span className="block text-xs text-pretty text-muted-foreground">{step.body}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
          <section className="rounded-xl border bg-card p-5 shadow-soft" aria-labelledby="signals-heading">
            <h2 id="signals-heading" className="text-sm font-semibold">
              Signals by category
            </h2>
            <p className="mt-0.5 mb-4 text-xs text-muted-foreground">All analyses this month</p>
            <SignalBreakdown counts={{}} />
          </section>
        </div>
      </div>

      {/* Samples */}
      <section id="samples" className="scroll-mt-24" aria-labelledby="samples-heading">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="samples-heading" className="text-base font-semibold">
              Start with a sample conversation
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Fictional transcripts written for demonstration. They aren&apos;t real customer conversations.
            </p>
          </div>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {sampleConversations.map((s) => (
            <SampleCard key={s.id} sample={s} />
          ))}
        </div>
      </section>
    </div>
  );
}
