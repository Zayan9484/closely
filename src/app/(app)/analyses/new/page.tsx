import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/app/page-header";
import { TranscriptForm } from "@/components/app/transcript-form";
import { UpgradePrompt } from "@/components/app/upgrade-prompt";
import { getUsage } from "@/lib/data";
import { isPreviewMode } from "@/lib/preview";

export const metadata: Metadata = { title: "New analysis" };

function TranscriptFormSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]" aria-hidden="true">
      <div className="space-y-5 rounded-xl border bg-card p-5">
        <div className="h-4 w-36 animate-pulse rounded bg-muted" />
        <div className="h-10 animate-pulse rounded-lg bg-muted" />
        <div className="h-4 w-24 animate-pulse rounded bg-muted" />
        <div className="h-80 animate-pulse rounded-lg bg-muted" />
      </div>
      <div className="h-72 animate-pulse rounded-xl border bg-card" />
    </div>
  );
}

export default function NewAnalysisPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="New analysis"
        description="Paste a sales conversation. Every finding comes back tied to quotes from the transcript."
      />
      <Suspense fallback={<TranscriptFormSkeleton />}>
        <NewAnalysisContent />
      </Suspense>
    </div>
  );
}

async function NewAnalysisContent() {
  const usage = await getUsage();
  const remaining = Math.max(usage.limit - usage.used, 0);
  if (remaining === 0) return <UpgradePrompt usage={usage} />;
  // TranscriptForm reads ?sample= from the URL; it's already inside this Suspense boundary.
  return <TranscriptForm remaining={remaining} preview={isPreviewMode()} />;
}
