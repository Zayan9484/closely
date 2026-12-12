import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Loader2, RotateCcw } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { PreviewBadge } from "@/components/app/preview-badge";
import { AutoRefresh } from "@/components/report/auto-refresh";
import { CopyEmailButton, DeleteAnalysisButton } from "@/components/report/report-actions";
import { ReportView } from "@/components/report/report-view";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { preprocessTranscript } from "@/lib/ai/preprocess";
import { getAnalysis } from "@/lib/data";
import type { AnalysisDetail } from "@/lib/data/types";
import { formatDate } from "@/lib/dates";
import { isPreviewMode } from "@/lib/preview";

export const metadata: Metadata = { title: "Analysis report" };

export default function AnalysisPage({ params }: PageProps<"/analyses/[id]">) {
  return (
    <Suspense
      fallback={
        <ReportColumn>
          <BackLink />
          <ReportSkeleton />
        </ReportColumn>
      }
    >
      <Report params={params} />
    </Suspense>
  );
}

function BackLink() {
  return (
    <Link
      href="/analyses"
      className="inline-flex items-center gap-1.5 rounded-badge text-label text-muted-foreground transition-colors duration-150 ease-out outline-hidden hover:text-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      All analyses
    </Link>
  );
}

/** Report width: the full 1120px content column, so tabs, cards and charts have room. */
function ReportColumn({ children }: { children: React.ReactNode }) {
  return <div className="space-y-6">{children}</div>;
}

async function Report({ params }: { params: PageProps<"/analyses/[id]">["params"] }) {
  const { id } = await params;
  const analysis = await getAnalysis(id);
  if (!analysis) notFound();
  const result = analysis.status === "completed" ? analysis.result : null;

  return (
    <ReportColumn>
      <BackLink />
      <ReportHeader analysis={analysis} />
      {analysis.status === "processing" && <ProcessingState />}
      {analysis.status === "failed" && <FailedState analysis={analysis} />}
      {result && <ReportView analysisId={analysis.id} isSample={analysis.isSample} result={result} turns={preprocessTranscript(analysis.transcript).turns} />}
    </ReportColumn>
  );
}

function ReportHeader({ analysis }: { analysis: AnalysisDetail }) {
  const meta = [
    analysis.prospectCompany,
    formatDate(analysis.createdAt),
    analysis.isSample ? "Sample report · fictional conversation" : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const hasActions = Boolean(analysis.result) || !analysis.isSample || isPreviewMode();
  return (
    <header className="flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-title text-foreground">{analysis.title}</h1>
        <p className="mt-1.5 text-meta text-muted-foreground">{meta}</p>
      </div>
      {hasActions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {isPreviewMode() && <PreviewBadge className="hidden lg:inline-flex" />}
          {analysis.result && (
            <CopyEmailButton subject={analysis.result.follow_up_email.subject} body={analysis.result.follow_up_email.body} />
          )}
          {!analysis.isSample && <DeleteAnalysisButton id={analysis.id} title={analysis.title} />}
        </div>
      )}
    </header>
  );
}

function ProcessingState() {
  return (
    <div className="space-y-8" aria-busy="true">
      <AutoRefresh intervalMs={5000} />
      <p className="flex items-center gap-2.5 text-body text-foreground">
        <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />
        Five specialist agents are reading the conversation, then a lead strategist writes the brief. This usually takes under a minute; this page updates automatically.
      </p>
      <ReportSkeleton />
    </div>
  );
}

function FailedState({ analysis }: { analysis: AnalysisDetail }) {
  return (
    <div className="rounded-card border bg-card">
      <EmptyState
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
    <div className="space-y-10" aria-hidden="true">
      <div className="space-y-3 border-b pb-8">
        <Skeleton className="h-7 w-72 max-w-full" />
        <Skeleton className="h-4.5 w-48" />
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="h-5.5 w-40" />
          <Skeleton className="h-4.5 w-full" />
          <Skeleton className="h-4.5 w-5/6" />
          <Skeleton className="h-14 w-full" />
        </div>
      ))}
    </div>
  );
}
