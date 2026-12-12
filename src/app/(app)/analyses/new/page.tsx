import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/app/page-header";
import { TranscriptForm } from "@/components/app/transcript-form";
import { UpgradePrompt } from "@/components/app/upgrade-prompt";
import { Skeleton } from "@/components/ui/skeleton";
import { getPreviewAccount, remainingAnalyses } from "@/lib/account";

export const metadata: Metadata = { title: "New analysis" };

function TranscriptFormSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]" aria-hidden="true">
      <div className="space-y-5 rounded-xl border bg-card p-6">
        <Skeleton className="h-3.5 w-36" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-[24rem] w-full" />
      </div>
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  );
}

export default function NewAnalysisPage() {
  const account = getPreviewAccount();
  const remaining = remainingAnalyses(account);

  return (
    <div className="space-y-8">
      <PageHeader
        title="New analysis"
        description="Paste a sales conversation and CallProof will surface signals, objections and next steps — each tied to the transcript."
      />
      {remaining === 0 ? (
        <UpgradePrompt planId={account.planId} />
      ) : (
        // The form reads ?sample= from the URL, which is request-time data.
        <Suspense fallback={<TranscriptFormSkeleton />}>
          <TranscriptForm remaining={remaining} />
        </Suspense>
      )}
    </div>
  );
}
