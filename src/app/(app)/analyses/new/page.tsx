import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/app/page-header";
import { TranscriptForm } from "@/components/app/transcript-form";
import { UpgradePrompt } from "@/components/app/upgrade-prompt";
import { getAnalysis, getUsage } from "@/lib/data";

export const metadata: Metadata = { title: "New analysis" };

/**
 * Server Actions on this page (createAnalysis) may run up to 60s: the Gemini
 * call is capped at 55s. Check that your hosting plan allows a 60s function
 * duration (Vercel: Project → Settings → Functions).
 */
export const maxDuration = 60;

function TranscriptFormSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]" aria-hidden="true">
      <div className="space-y-5 rounded-card border bg-card p-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="h-16 animate-pulse rounded-control bg-muted" />
          <div className="h-16 animate-pulse rounded-control bg-muted" />
        </div>
        <div className="h-24 animate-pulse rounded-control bg-muted" />
        <div className="h-80 animate-pulse rounded-control bg-muted" />
      </div>
      <div className="h-72 animate-pulse rounded-card border bg-card" />
    </div>
  );
}

export default function NewAnalysisPage({ searchParams }: PageProps<"/analyses/new">) {
  return (
    <div className="space-y-8">
      <PageHeader
        title="New analysis"
        description="Paste a sales conversation. Every finding comes back tied to quotes from the transcript."
      />
      <Suspense fallback={<TranscriptFormSkeleton />}>
        <NewAnalysisContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NewAnalysisContent({ searchParams }: { searchParams: PageProps<"/analyses/new">["searchParams"] }) {
  const params = await searchParams;
  const usage = await getUsage();
  const remaining = Math.max(usage.limit - usage.used, 0);
  if (remaining === 0) return <UpgradePrompt usage={usage} />;

  // "Try again" from a failed analysis pre-fills its inputs (only the viewer's own).
  const fromId = typeof params.from === "string" ? params.from : undefined;
  const from = fromId ? await getAnalysis(fromId) : null;
  const initialValues = from
    ? {
        title: from.title,
        prospectCompany: from.prospectCompany ?? "",
        dealContext: from.dealContext ?? "",
        transcript: from.transcript,
      }
    : undefined;

  return (
    <TranscriptForm
      remaining={remaining}
      initialValues={initialValues}
      initialSampleId={!from && typeof params.sample === "string" ? params.sample : undefined}
    />
  );
}
