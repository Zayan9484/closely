import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/app/page-header";
import { TranscriptForm } from "@/components/app/transcript-form";
import { UpgradePrompt } from "@/components/app/upgrade-prompt";
import { Skeleton } from "@/components/ui/skeleton";
import { isBillingConfigured, isBillingSandbox } from "@/lib/billing/server";
import { getAnalysis, getUsage } from "@/lib/data";
import { isPreviewMode } from "@/lib/preview";
import { isTranscriptionConfigured } from "@/lib/transcription/assemblyai";

export const metadata: Metadata = { title: "New analysis" };

/**
 * createAnalysis returns right away and runs the Claude agents in after(),
 * which lives within this route's maxDuration: sub-agents get up to 160s,
 * the lead the rest of a 240s budget. 300s is the maximum on Vercel Hobby
 * (Fluid compute), and after() work shares it; a row the platform cuts off
 * counts as failed after PROCESSING_STALE_MS (src/lib/usage.ts).
 */
export const maxDuration = 300;

function TranscriptFormSkeleton() {
  return (
    <div className="max-w-[720px] space-y-4" aria-hidden="true">
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-15" />
        <Skeleton className="h-15" />
      </div>
      <Skeleton className="h-28" />
      <Skeleton className="h-80" />
    </div>
  );
}

export default function NewAnalysisPage({ searchParams }: PageProps<"/analyses/new">) {
  return (
    <div className="space-y-8">
      <PageHeader
        title="New analysis"
        description="Paste a sales conversation, or upload recordings and transcripts. Every finding comes back tied to quotes."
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
  if (remaining === 0) {
    return <UpgradePrompt usage={usage} billingAvailable={isBillingConfigured()} sandbox={isBillingSandbox()} />;
  }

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
  // In preview the upload tab shows recordings too, so the form can be tried; submitting explains preview.
  const recordingsEnabled = isPreviewMode() || isTranscriptionConfigured();

  return (
    <TranscriptForm
      remaining={remaining}
      billingAvailable={isBillingConfigured()}
      initialValues={initialValues}
      initialMode={from && from.source !== "paste" ? "upload" : params.mode === "upload" ? "upload" : "paste"}
      recordingsEnabled={recordingsEnabled}
      initialSampleId={!from && typeof params.sample === "string" ? params.sample : undefined}
    />
  );
}
