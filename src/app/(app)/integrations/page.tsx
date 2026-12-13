import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AudioLines, Lock } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { DisconnectRetellButton, RetellConnectForm, SyncCallsButton } from "@/components/app/retell-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getRetellConnection } from "@/lib/data/integrations";
import type { RetellConnection } from "@/lib/data/types";
import { formatCallTime, SYNC_MAX_CALLS, SYNC_WINDOW_DAYS } from "@/lib/integrations/retell-calls";

export const metadata: Metadata = { title: "Integrations" };

/** "Sync calls" runs on this page: Retell paging plus transcript fetches, within Vercel Hobby's 300 s. */
export const maxDuration = 300;

export default function IntegrationsPage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Integrations" description="Bring in calls from the tools you already use." />
      <Suspense fallback={<Skeleton className="h-72 rounded-card" aria-hidden="true" />}>
        <RetellCard />
      </Suspense>
    </div>
  );
}

async function RetellCard() {
  const connection = await getRetellConnection();
  const connected = connection.status === "connected";
  return (
    <section aria-labelledby="retell-title" className="max-w-3xl overflow-hidden rounded-card border bg-card shadow-card">
      <div className="flex items-start justify-between gap-4 border-b px-6 py-5">
        <div className="flex min-w-0 items-center gap-3.5">
          <span
            className="flex size-10 shrink-0 items-center justify-center rounded-control bg-brand-subtle text-brand-text ring-1 ring-brand-muted ring-inset"
            aria-hidden="true"
          >
            <AudioLines className="size-5" />
          </span>
          <div className="min-w-0">
            <h2 id="retell-title" className="text-heading text-foreground">
              Retell AI
            </h2>
            <p className="mt-0.5 text-meta text-muted-foreground">Import transcripts from your Retell voice agents.</p>
          </div>
        </div>
        {connected ? <Badge variant="success">Connected</Badge> : <Badge>Not connected</Badge>}
      </div>
      <div className="p-6">{connected ? <Connected connection={connection} /> : <Connect preview={connection.status === "preview"} />}</div>
    </section>
  );
}

const STEPS = [
  <>
    In Retell, open <strong className="font-medium text-foreground">Settings → API Keys → Add Key</strong>.
  </>,
  <>
    Tick <strong className="font-medium text-foreground">Restrict permissions</strong> and set only{" "}
    <strong className="font-medium text-foreground">History</strong> to Read.
  </>,
  <>Save, then paste the key here.</>,
];

function Connect({ preview }: { preview: boolean }) {
  return (
    <div className="space-y-5">
      <ol className="grid gap-2.5">
        {STEPS.map((step, i) => (
          <li key={i} className="flex items-center gap-3 text-body text-muted-foreground">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-caption text-foreground tabular" aria-hidden="true">
              {i + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
      <RetellConnectForm disabled={preview} />
      <p className="flex items-center gap-1.5 text-meta text-muted-foreground">
        <Lock className="size-3.5 shrink-0" aria-hidden="true" />
        {preview ? "Connecting isn't available in preview." : "Stored encrypted and never shown again."}
      </p>
    </div>
  );
}

function Connected({ connection }: { connection: Extract<RetellConnection, { status: "connected" }> }) {
  const rows = [
    { label: "Connected", value: formatCallTime(connection.connectedAt) },
    {
      label: "Last sync",
      value: connection.lastSyncedAt
        ? `${formatCallTime(connection.lastSyncedAt)} · ${connection.lastSyncCount ?? 0} new`
        : "Not synced yet",
    },
    { label: "Imported calls", value: connection.importedCount.toLocaleString("en-US") },
  ];
  return (
    <div className="space-y-6">
      <dl className="grid gap-4 sm:grid-cols-3">
        {rows.map((r) => (
          <div key={r.label}>
            <dt className="text-meta text-muted-foreground">{r.label}</dt>
            <dd className="mt-0.5 text-body text-foreground tabular">{r.value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <SyncCallsButton variant="default" />
          <Button asChild variant="secondary">
            <Link href="/calls">View calls</Link>
          </Button>
          <DisconnectRetellButton />
        </div>
        <p className="text-meta text-muted-foreground">
          Up to {SYNC_MAX_CALLS} calls from the last {SYNC_WINDOW_DAYS} days per sync.
        </p>
      </div>
    </div>
  );
}
