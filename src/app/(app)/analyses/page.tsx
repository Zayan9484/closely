import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft, ChevronRight, FileText, Plus } from "lucide-react";

import { AnalysesTable, AnalysesTableSkeleton } from "@/components/app/analyses-table";
import { AnalysisRowMenu } from "@/components/app/analysis-row-menu";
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
          <Button asChild className="lg:hidden">
            <Link href="/analyses/new">
              <Plus data-icon="inline-start" />
              New analysis
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<div className="overflow-hidden rounded-card border bg-card shadow-card"><AnalysesTableSkeleton rows={8} /></div>}>
        <AnalysesList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function AnalysesList({ searchParams }: { searchParams: PageProps<"/analyses">["searchParams"] }) {
  const params = await searchParams;
  const preview = isPreviewMode();
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const data = await listAnalyses({ page, empty: preview && params.empty === "1" });

  if (data.total === 0) {
    return (
      <div className="rounded-card border bg-card shadow-card">
        <EmptyState
          icon={FileText}
          className="py-16"
          title="Analyze your first sales conversation"
          description="Paste a call transcript and Closely surfaces buying signals, objections and missed opportunities, each backed by quotes from the conversation."
        >
          <Button asChild>
            <Link href="/analyses/new">New analysis</Link>
          </Button>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-card border bg-card shadow-card">
        <div className="flex items-center justify-between gap-4 border-b px-6 py-4">
          <div>
            <h2 className="text-heading text-foreground">All analyses</h2>
            <p className="mt-0.5 text-meta text-muted-foreground tabular">
              {data.total} {data.total === 1 ? "conversation" : "conversations"}
            </p>
          </div>
        </div>
        <AnalysesTable
          analyses={data.items}
          caption="All analyses"
          rowMenu={(a) => <AnalysisRowMenu id={a.id} title={a.title} canDelete={!preview} />}
        />
      </div>
      {data.pageCount > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between gap-4">
          <p className="text-meta text-muted-foreground tabular">
            Page {data.page} of {data.pageCount} · {data.total} analyses
          </p>
          <div className="flex gap-2">
            <PageLink page={data.page - 1} disabled={data.page <= 1} label="Previous" icon="prev" />
            <PageLink page={data.page + 1} disabled={data.page >= data.pageCount} label="Next" icon="next" />
          </div>
        </nav>
      )}
    </div>
  );
}

function PageLink({ page, disabled, label, icon }: { page: number; disabled: boolean; label: string; icon: "prev" | "next" }) {
  const content = (
    <>
      {icon === "prev" && <ChevronLeft data-icon="inline-start" />}
      {label}
      {icon === "next" && <ChevronRight data-icon="inline-end" />}
    </>
  );
  if (disabled) {
    return (
      <Button variant="secondary" size="sm" disabled>
        {content}
      </Button>
    );
  }
  return (
    <Button asChild variant="secondary" size="sm">
      <Link href={page <= 1 ? "/analyses" : `/analyses?page=${page}`}>{content}</Link>
    </Button>
  );
}
