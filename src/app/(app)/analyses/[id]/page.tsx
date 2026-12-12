import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, CircleAlert, Loader2, RotateCcw } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { PreviewBadge } from "@/components/app/preview-badge";
import { AutoRefresh } from "@/components/report/auto-refresh";
import { InterestBar, InterestMetric } from "@/components/report/interest-score";
import { CopyEmailButton, DeleteAnalysisButton } from "@/components/report/report-actions";
import { ReportView } from "@/components/report/report-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { preprocessTranscript } from "@/lib/ai/preprocess";
import { getAnalysis } from "@/lib/data";
import type { AnalysisDetail } from "@/lib/data/types";
import { formatDate } from "@/lib/dates";
import { isPreviewMode } from "@/lib/preview";

export const metadata: Metadata = { title: "Analysis report" };

export default function AnalysisPage({ params }: PageProps<"/analyses/[id]">) {
  return (
    <div className="space-y-8">
      <Link
        href="/analyses"
        className="inline-flex items-center gap-1.5 rounded-badge text-label text-muted-foreground transition-colors duration-150 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/30"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All analyses
      </Link>
      <Suspense fallback={<ReportSkeleton />}>
        <Report params={params} />
      </Suspense>
    </div>
  );
}

async function Report({ params }: { params: PageProps<"/analyses/[id]">["params"] }) {
  const { id } = await params;
  const analysis = await getAnalysis(id);
  if (!analysis) notFound();

  return (
    <>
      <ReportHeader analysis={analysis} />
      {analysis.status === "processing" && <ProcessingState />}
      {analysis.status === "failed" && <FailedState analysis={analysis} />}
      {analysis.status === "completed" && analysis.result && (
        <ReportView result={analysis.result} turns={preprocessTranscript(analysis.transcript).turns} />
      )}
    </>
  );
}

function ReportHeader({ analysis }: { analysis: AnalysisDetail }) {
  const meta = [analysis.prospectCompany, formatDate(analysis.createdAt)].filter(Boolean).join(" · ");
  const score = analysis.result?.interest.score;
  const hasBadges = analysis.isSample || isPreviewMode();
  const hasActions = Boolean(analysis.result) || !analysis.isSample;
  return (
    <header className="space-y-4 border-b pb-6">
      {(hasBadges || hasActions) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {analysis.isSample && <Badge variant="outline">Sample report · fictional conversation</Badge>}
            {isPreviewMode() && <PreviewBadge className="hidden lg:inline-flex" />}
          </div>
          <div className="flex flex-wrap gap-2">
            {analysis.result && (
              <CopyEmailButton subject={analysis.result.follow_up_email.subject} body={analysis.result.follow_up_email.body} />
            )}
            {!analysis.isSample && <DeleteAnalysisButton id={analysis.id} title={analysis.title} />}
          </div>
        </div>
      )}
      {/* Title and interest score share a baseline on desktop. */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-baseline lg:justify-between lg:gap-8">
        <h1 className="min-w-0 text-title text-foreground">{analysis.title}</h1>
        {score !== undefined && <InterestMetric score={score} className="shrink-0" />}
      </div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <p className="text-body text-muted-foreground">{meta}</p>
        {score !== undefined && <InterestBar score={score} className="w-full lg:w-64" />}
      </div>
    </header>
  );
}

function ProcessingState() {
  return (
    <div className="space-y-6" aria-busy="true">
      <AutoRefresh intervalMs={5000} />
      <div className="flex items-center gap-3 rounded-card border bg-card px-5 py-4">
        <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />
        <p className="text-body text-foreground">
          Analyzing this conversation. This usually takes 15–40 seconds; this page updates automatically.
        </p>
      </div>
      <ReportSkeleton />
    </div>
  );
}

function FailedState({ analysis }: { analysis: AnalysisDetail }) {
  return (
    <div className="rounded-card border bg-card">
      <EmptyState
        icon={CircleAlert}
        title="This analysis didn't finish"
        description={analysis.errorMessage ?? "Something went wrong. No credit was used."}
      >
        <Button asChild>
          <Link href={`/analyses/new?from=${analysis.id}`}>
            <RotateCcw data-icon="inline-start" />
            Try again
          </Link>
        </Button>
      </EmptyState>
    </div>
  );
}

function ReportSkeleton() {
  return (
    <div className="space-y-8" aria-hidden="true">
      <div className="space-y-2">
        <div className="h-8 w-72 max-w-full animate-pulse rounded bg-muted" />
        <div className="h-5 w-48 animate-pulse rounded bg-muted" />
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="space-y-3">
          <div className="h-6 w-40 animate-pulse rounded bg-muted" />
          <div className="h-32 animate-pulse rounded-card border bg-card" />
        </div>
      ))}
    </div>
  );
}
