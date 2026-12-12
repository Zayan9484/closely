import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Loader2, RotateCcw } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { PreviewBadge } from "@/components/app/preview-badge";
import { AutoRefresh } from "@/components/report/auto-refresh";
import { InterestBar, InterestMetric } from "@/components/report/interest-score";
import { CopyEmailButton, DeleteAnalysisButton } from "@/components/report/report-actions";
import { ReportView } from "@/components/report/report-view";
import { reportSections } from "@/components/report/sections";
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
      className="inline-flex items-center gap-1.5 rounded-badge text-label text-muted-foreground transition-colors duration-150 ease-out outline-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      All analyses
    </Link>
  );
}

/** Single reading column (760px); at ≥1280px an "On this page" index sits to its right. */
function ReportColumn({ children, index = false }: { children: React.ReactNode; index?: boolean }) {
  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,760px)_180px] xl:justify-between xl:gap-12">
      <div className="mx-auto w-full max-w-[760px] space-y-8 xl:mx-0">{children}</div>
      {index && (
        <nav aria-label="On this page" className="hidden xl:block">
          <div className="sticky top-10 pt-12">
            <p className="text-caption text-muted-foreground">On this page</p>
            <ul className="mt-3 border-l">
              {reportSections.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="-ml-px block border-l border-transparent py-1 pl-3 text-meta text-muted-foreground transition-colors duration-150 ease-out outline-none hover:border-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      )}
    </div>
  );
}

async function Report({ params }: { params: PageProps<"/analyses/[id]">["params"] }) {
  const { id } = await params;
  const analysis = await getAnalysis(id);
  if (!analysis) notFound();
  const result = analysis.status === "completed" ? analysis.result : null;

  return (
    <ReportColumn index={Boolean(result)}>
      <BackLink />
      <ReportHeader analysis={analysis} />
      {analysis.status === "processing" && <ProcessingState />}
      {analysis.status === "failed" && <FailedState analysis={analysis} />}
      {result && <ReportView result={result} turns={preprocessTranscript(analysis.transcript).turns} />}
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
  const score = analysis.result?.interest.score;
  const hasActions = Boolean(analysis.result) || !analysis.isSample || isPreviewMode();
  return (
    <header className="border-b pb-8">
      {/* Title and interest score share a baseline from 1024px. */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-baseline lg:justify-between lg:gap-8">
        <h1 className="min-w-0 text-title text-foreground">{analysis.title}</h1>
        {score !== undefined && <InterestMetric score={score} className="shrink-0" />}
      </div>
      <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <p className="text-meta text-muted-foreground">{meta}</p>
        {score !== undefined && <InterestBar score={score} className="w-full lg:w-48" />}
      </div>
      {hasActions && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {analysis.result && (
            <CopyEmailButton subject={analysis.result.follow_up_email.subject} body={analysis.result.follow_up_email.body} />
          )}
          {!analysis.isSample && <DeleteAnalysisButton id={analysis.id} title={analysis.title} />}
          {isPreviewMode() && <PreviewBadge className="ml-auto hidden lg:inline-flex" />}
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
        Analyzing this conversation. This usually takes 15–40 seconds; this page updates automatically.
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
