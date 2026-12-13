import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft, ChevronRight, PhoneCall, Plug } from "lucide-react";

import { AnalysesTableSkeleton } from "@/components/app/analyses-table";
import { CallsTable } from "@/components/app/calls-table";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { SyncCallsButton } from "@/components/app/retell-controls";
import { AutoRefresh } from "@/components/report/auto-refresh";
import { Button } from "@/components/ui/button";
import { getRetellConnection, listImportedCalls, parseCallFilter } from "@/lib/data/integrations";
import type { ImportedCallFilter } from "@/lib/data/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Calls" };

/** "Analyze selected" runs the Claude agents in after() within this route's 300 s (see /analyses/new). */
export const maxDuration = 300;

const FILTERS: { value: ImportedCallFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "not_analyzed", label: "Not analyzed" },
  { value: "analyzing", label: "Analyzing" },
  { value: "analyzed", label: "Analyzed" },
  { value: "failed", label: "Failed" },
];

function href(filter: ImportedCallFilter, page = 1) {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("status", filter);
  if (page > 1) params.set("page", String(page));
  const q = params.toString();
  return q ? `/calls?${q}` : "/calls";
}

export default function CallsPage({ searchParams }: PageProps<"/calls">) {
  return (
    <div className="space-y-8">
      <Suspense fallback={<PageHeader title="Calls" description="Calls imported from Retell AI. Pick the ones to analyze." />}>
        <CallsHeader />
      </Suspense>
      <Suspense
        fallback={
          <div className="overflow-hidden rounded-card border bg-card shadow-card">
            <AnalysesTableSkeleton rows={8} />
          </div>
        }
      >
        <CallsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CallsHeader() {
  const connection = await getRetellConnection();
  return (
    <PageHeader
      title="Calls"
      description="Calls imported from Retell AI. Pick the ones to analyze."
      actions={connection.status === "connected" ? <SyncCallsButton /> : undefined}
    />
  );
}

async function CallsList({ searchParams }: { searchParams: PageProps<"/calls">["searchParams"] }) {
  const params = await searchParams;
  const filter = parseCallFilter(params.status);
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const [connection, data] = await Promise.all([getRetellConnection(), listImportedCalls({ page, filter })]);
  const preview = connection.status === "preview";

  if (data.total === 0 && filter === "all") {
    const connected = connection.status === "connected";
    return (
      <div className="rounded-card border bg-card shadow-card">
        <EmptyState
          icon={connected ? PhoneCall : Plug}
          className="py-16"
          title={connected ? "No calls imported yet" : "Connect Retell AI"}
          description={
            connected
              ? "Sync to import your Retell call transcripts. Nothing is analyzed until you choose."
              : "Import transcripts from your Retell voice agents, then pick the calls to analyze."
          }
        >
          {connected ? (
            <SyncCallsButton variant="default" />
          ) : (
            <Button asChild>
              <Link href="/integrations">Go to Integrations</Link>
            </Button>
          )}
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {data.items.some((c) => c.status === "analyzing") && <AutoRefresh intervalMs={5000} />}
      <nav aria-label="Filter by status" className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            href={href(f.value)}
            aria-current={f.value === filter ? "page" : undefined}
            className={cn(
              "rounded-control px-3 py-1.5 text-label whitespace-nowrap transition-colors duration-150 ease-out outline-hidden focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring",
              f.value === filter ? "bg-brand-subtle text-brand-text ring-1 ring-brand-muted ring-inset" : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            {f.label}
          </Link>
        ))}
      </nav>
      <div className="overflow-hidden rounded-card border bg-card shadow-card">
        {data.items.length ? (
          <CallsTable key={`${filter}-${data.page}`} calls={data.items} preview={preview} />
        ) : (
          <EmptyState title="No calls here" description="No imported calls have this status." className="py-12" />
        )}
      </div>
      {data.pageCount > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between gap-4">
          <p className="text-meta text-muted-foreground tabular">
            Page {data.page} of {data.pageCount} · {data.total} calls
          </p>
          <div className="flex gap-2">
            <PageLink to={data.page > 1 ? href(filter, data.page - 1) : null} label="Previous" icon="prev" />
            <PageLink to={data.page < data.pageCount ? href(filter, data.page + 1) : null} label="Next" icon="next" />
          </div>
        </nav>
      )}
    </div>
  );
}

function PageLink({ to, label, icon }: { to: string | null; label: string; icon: "prev" | "next" }) {
  const content = (
    <>
      {icon === "prev" && <ChevronLeft data-icon="inline-start" />}
      {label}
      {icon === "next" && <ChevronRight data-icon="inline-end" />}
    </>
  );
  if (!to) {
    return (
      <Button variant="secondary" size="sm" disabled>
        {content}
      </Button>
    );
  }
  return (
    <Button asChild variant="secondary" size="sm">
      <Link href={to}>{content}</Link>
    </Button>
  );
}
