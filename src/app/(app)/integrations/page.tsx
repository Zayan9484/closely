import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ExternalLink, Lock } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { RelativeTime } from "@/components/app/relative-time";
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

/** Opens the signed-in Retell workspace's API Keys page (Retell redirects to the right org). */
const RETELL_API_KEYS_URL = "https://dashboard.retellai.com/settings/api-keys";

export default function IntegrationsPage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Integrations" description="Bring in calls from the tools you already use." />
      <Suspense fallback={<Skeleton className="h-64 max-w-4xl rounded-card" aria-hidden="true" />}>
        <RetellCard />
      </Suspense>
    </div>
  );
}

/** Retell's official mark (retellai.com/logos), dark on light and white on dark. */
function RetellMark() {
  return (
    <span className="flex size-11 shrink-0 items-center justify-center rounded-control border bg-card shadow-xs" aria-hidden="true">
      <Image src="/integrations/retell-mark.svg" alt="" width={30} height={30} unoptimized className="dark:hidden" />
      <Image src="/integrations/retell-mark-white.svg" alt="" width={30} height={30} unoptimized className="hidden dark:block" />
    </span>
  );
}

async function RetellCard() {
  const connection = await getRetellConnection();
  const connected = connection.status === "connected";
  return (
    <section aria-labelledby="retell-title" className="max-w-4xl overflow-hidden rounded-card border bg-card shadow-card">
      <div className="flex items-center justify-between gap-4 border-b px-6 py-5">
        <div className="flex min-w-0 items-center gap-3.5">
          <RetellMark />
          <div className="min-w-0">
            <h2 id="retell-title" className="text-heading text-foreground">
              Retell AI
            </h2>
            <p className="mt-0.5 text-meta text-muted-foreground">Import transcripts from your Retell voice agents.</p>
          </div>
        </div>
        {connected ? (
          <Badge variant="success">Connected</Badge>
        ) : (
          <Badge variant="outline">Not connected</Badge>
        )}
      </div>
      {connected ? <Connected connection={connection} /> : <Connect preview={connection.status === "preview"} />}
    </section>
  );
}

const strong = "font-medium text-foreground";

function Connect({ preview }: { preview: boolean }) {
  const steps = [
    <>
      Open{" "}
      <a
        href={RETELL_API_KEYS_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-medium text-brand-text underline-offset-4 hover:underline"
      >
        Settings → API Keys
        <ExternalLink className="size-3.5" aria-hidden="true" />
        <span className="sr-only">(opens in a new tab)</span>
      </a>{" "}
      in Retell.
    </>,
    <>
      Click <strong className={strong}>Add Key</strong>, tick <strong className={strong}>Restrict permissions</strong> and set only{" "}
      <strong className={strong}>History</strong> to Read.
    </>,
    <>Save, then paste the key here.</>,
  ];

  return (
    <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <ol className="grid content-start gap-3.5 px-6 py-6 md:border-r">
        {steps.map((step, i) => (
          <li key={i} className="flex gap-3 text-body text-muted-foreground">
            <span
              className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-caption font-semibold text-brand-text tabular"
              aria-hidden="true"
            >
              {i + 1}
            </span>
            <span className="pt-0.5">{step}</span>
          </li>
        ))}
      </ol>
      <div className="space-y-3 border-t bg-muted/40 px-6 py-6 md:border-t-0">
        <RetellConnectForm disabled={preview} />
        <p className="flex items-center gap-1.5 text-meta text-muted-foreground">
          <Lock className="size-3.5 shrink-0" aria-hidden="true" />
          {preview ? "Connecting isn't available in preview." : "Stored encrypted and never shown again."}
        </p>
      </div>
    </div>
  );
}

function Connected({ connection }: { connection: Extract<RetellConnection, { status: "connected" }> }) {
  return (
    <>
      <dl className="grid grid-cols-3 gap-px bg-border">
        <Stat label="Imported">
          <span className="tabular">{connection.importedCount.toLocaleString("en-US")}</span>
        </Stat>
        <Stat label="Last sync">
          {connection.lastSyncedAt ? (
            <>
              <RelativeTime iso={connection.lastSyncedAt} title={formatCallTime(connection.lastSyncedAt)} />
              <span className="text-muted-foreground">· {connection.lastSyncCount ?? 0} new</span>
            </>
          ) : (
            <span className="text-muted-foreground">Not synced yet</span>
          )}
        </Stat>
        <Stat label="Connected">
          <RelativeTime iso={connection.connectedAt} title={formatCallTime(connection.connectedAt)} />
        </Stat>
      </dl>
      <div className="flex flex-col gap-4 border-t px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <SyncCallsButton variant="default" />
          <Button asChild variant="secondary">
            <Link href="/calls">
              View calls
              <ArrowRight data-icon="inline-end" />
            </Link>
          </Button>
        </div>
        <DisconnectRetellButton />
      </div>
      <p className="border-t bg-muted/40 px-6 py-2.5 text-meta text-muted-foreground">
        Each sync imports up to {SYNC_MAX_CALLS} new calls from the last {SYNC_WINDOW_DAYS} days. Nothing is analyzed until you choose.
      </p>
    </>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 bg-card px-4 py-4 sm:px-6">
      <dt className="text-meta text-muted-foreground">{label}</dt>
      <dd className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-subheading text-foreground">{children}</dd>
    </div>
  );
}
