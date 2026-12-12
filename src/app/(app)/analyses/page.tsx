import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FileText, Plus } from "lucide-react";

import { AnalysesTable, AnalysesTableSkeleton } from "@/components/app/analyses-table";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { listAnalyses } from "@/lib/data";
import { isPreviewMode } from "@/lib/preview";

export const metadata: Metadata = { title: "Analyses" };

export default function AnalysesPage({ searchParams }: PageProps<"/analyses">) {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Analyses"
        description="Every conversation you've analyzed, newest first."
        actions={
          <Button asChild>
            <Link href="/analyses/new">
              <Plus data-icon="inline-start" />
              New analysis
            </Link>
          </Button>
        }
      />
      <div className="overflow-hidden rounded-xl border bg-card">
        <Suspense fallback={<AnalysesTableSkeleton rows={6} />}>
          <AnalysesList searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function AnalysesList({ searchParams }: { searchParams: PageProps<"/analyses">["searchParams"] }) {
  const params = await searchParams;
  const analyses = await listAnalyses({ empty: isPreviewMode() && params.empty === "1" });

  if (analyses.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        className="py-16"
        title="Analyze your first sales conversation"
        description="Paste a call transcript and CallProof surfaces buying signals, objections and missed opportunities, each backed by quotes from the conversation."
      >
        <Button asChild>
          <Link href="/analyses/new">
            <Plus data-icon="inline-start" />
            New analysis
          </Link>
        </Button>
      </EmptyState>
    );
  }
  return <AnalysesTable analyses={analyses} caption="All analyses" />;
}
