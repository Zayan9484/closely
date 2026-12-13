import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Building2, CalendarDays, FileAudio, FileText, Info, Loader2, PhoneCall, RotateCcw } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { SyntheticBadge } from "@/components/shared/synthetic-badge";
import { AutoRefresh } from "@/components/report/auto-refresh";
import { CopyEmailButton, DeleteAnalysisButton } from "@/components/report/report-actions";
import { ReportView } from "@/components/report/report-view";
import { TranscriptionSync } from "@/components/report/transcription-sync";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { preprocessTranscript } from "@/lib/ai/preprocess";
import { getAnalysis } from "@/lib/data";
import type { AnalysisDetail } from "@/lib/data/types";
import { formatDate } from "@/lib/dates";
import { formatDuration } from "@/lib/uploads";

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
      {analysis.status === "processing" && <ProcessingState analysis={analysis} />}
      {analysis.status === "failed" && <FailedState analysis={analysis} />}
      {result && analysis.transcriptTruncated && (
        <p className="flex items-start gap-2.5 rounded-control bg-muted px-3.5 py-2.5 text-meta text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          This conversation was longer than 60,000 characters, so only the first 60,000 were analyzed. Findings from the end of the conversation may be missing.
        </p>
      )}
      {result && <ReportView analysisId={analysis.id} isSample={analysis.isSample} result={result} turns={preprocessTranscript(analysis.transcript).turns} />}
    </ReportColumn>
  );
}

function ReportHeader({ analysis }: { analysis: AnalysisDetail }) {
  const hasActions = Boolean(analysis.result) || !analysis.isSample;
  const initials = (analysis.prospectCompany ?? analysis.title)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <header className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        <span
          className="hidden size-14 shrink-0 items-center justify-center rounded-card bg-gradient-to-br from-brand to-indigo font-display text-heading font-bold text-primary-foreground shadow-button sm:flex dark:text-background"
          aria-hidden="true"
        >
          {initials || "?"}
        </span>
        <div className="min-w-0">
          <h1 className="text-title text-foreground">{analysis.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-meta text-muted-foreground">
            {analysis.prospectCompany && (
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="size-3.5" aria-hidden="true" />
                {analysis.prospectCompany}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-3.5" aria-hidden="true" />
              {formatDate(analysis.createdAt)}
            </span>
            {analysis.sourceName && (
              <span className="inline-flex min-w-0 items-center gap-1.5">
                {analysis.source === "retell" ? (
                  <PhoneCall className="size-3.5 shrink-0" aria-hidden="true" />
                ) : analysis.source === "recording" ? (
                  <FileAudio className="size-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <FileText className="size-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">
                  {analysis.sourceName}
                  {analysis.recordingSeconds ? ` · ${formatDuration(analysis.recordingSeconds)}` : ""}
                </span>
              </span>
            )}
            {analysis.isSample && <SyntheticBadge label="Sample report · fictional conversation" />}
          </div>
        </div>
      </div>
      {hasActions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {analysis.result && (
            <CopyEmailButton subject={analysis.result.follow_up_email.subject} body={analysis.result.follow_up_email.body} />
          )}
          {!analysis.isSample && <DeleteAnalysisButton id={analysis.id} title={analysis.title} />}
        </div>
      )}
    </header>
  );
}

function ProcessingState({ analysis }: { analysis: AnalysisDetail }) {
  const transcribing = analysis.stage === "transcribing";
  return (
    <div className="space-y-8" aria-busy="true">
      {transcribing ? <TranscriptionSync analysisId={analysis.id} /> : <AutoRefresh intervalMs={5000} />}
      <p className="flex items-center gap-2.5 text-body text-foreground" aria-live="polite">
        <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" aria-hidden="true" />
        {transcribing
          ? "Transcribing the recording and labelling who said what. This usually takes a minute or two (longer for long meetings), then the analysis starts. You can leave this page; it carries on without you."
          : "Five specialist agents are reading the conversation, then a lead strategist writes the brief. This usually takes under a minute; this page updates automatically."}
      </p>
      <ReportSkeleton />
    </div>
  );
}

function FailedState({ analysis }: { analysis: AnalysisDetail }) {
  return (
    <div className="rounded-card border bg-card shadow-card">
      <EmptyState
        title="This analysis didn't finish"
        description={analysis.errorMessage ?? "Something went wrong. No credit was used."}
      >
        <Button asChild>
          {/* A Retell call runs again from Calls, so the call stays linked to its report. */}
          <Link href={analysis.source === "retell" ? "/calls?status=failed" : `/analyses/new?from=${analysis.id}`}>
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
