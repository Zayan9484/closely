"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { ArrowRight, Globe, Loader2, PhoneIncoming, PhoneOutgoing, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { analyzeImportedCalls } from "@/app/actions/integrations";
import { Button } from "@/components/ui/button";
import { DotLabel } from "@/components/ui/dot";
import { formatDate } from "@/lib/dates";
import type { ImportedCallStatus, ImportedCallSummary } from "@/lib/data/types";
import { MAX_CALLS_PER_RUN } from "@/lib/integrations/retell-calls";
import { formatDuration } from "@/lib/uploads";
import { cn } from "@/lib/utils";

/** A call can be (re)analyzed when it has no analysis yet, or its analysis failed. */
function canAnalyze(c: ImportedCallSummary) {
  return c.analyzable && (c.status === "not_analyzed" || c.status === "failed");
}

function timeOf(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }).format(new Date(iso));
}

const checkbox = "size-4 shrink-0 cursor-pointer rounded-badge accent-brand disabled:cursor-not-allowed disabled:opacity-40";

/**
 * Imported calls with row checkboxes, select-all on the page and "Analyze
 * selected". Analyzed rows open their report; failed ones can run again.
 */
export function CallsTable({ calls, preview }: { calls: ImportedCallSummary[]; preview: boolean }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState<Set<string>>(new Set());

  const selectable = useMemo(() => calls.filter(canAnalyze).map((c) => c.id), [calls]);
  // Drop selections that are no longer selectable (e.g. after a refresh).
  const chosen = useMemo(() => [...selected].filter((id) => selectable.includes(id)), [selected, selectable]);
  const allChosen = selectable.length > 0 && chosen.length === selectable.length;
  const tooMany = chosen.length > MAX_CALLS_PER_RUN;

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function analyze(ids: string[]) {
    if (preview) {
      toast.error("Analysis isn't available in preview. Nothing was sent or stored.");
      return;
    }
    setRunning(new Set(ids));
    startTransition(async () => {
      const result = await analyzeImportedCalls(ids);
      setRunning(new Set());
      if (!result) return; // redirected to the report
      if (result.status === "error") {
        toast.error(result.message);
        return;
      }
      if (result.status === "ok") toast.success(result.message);
      setSelected(new Set());
      router.refresh();
    });
  }

  return (
    <div className="text-body">
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b px-6 py-2.5">
        <label className="flex items-center gap-3 text-label text-muted-foreground">
          <input
            type="checkbox"
            className={checkbox}
            checked={allChosen}
            ref={(el) => {
              if (el) el.indeterminate = chosen.length > 0 && !allChosen;
            }}
            disabled={!selectable.length || pending}
            onChange={() => setSelected(allChosen ? new Set() : new Set(selectable))}
          />
          {chosen.length ? `${chosen.length} selected` : "Select all on page"}
        </label>
        <div className="flex items-center gap-3">
          {tooMany && <span className="text-meta text-warning">Up to {MAX_CALLS_PER_RUN} at a time</span>}
          <Button size="sm" disabled={!chosen.length || tooMany} loading={pending && running.size > 1} onClick={() => analyze(chosen)}>
            <Sparkles data-icon="inline-start" />
            Analyze selected{chosen.length ? ` (${chosen.length})` : ""}
          </Button>
        </div>
      </div>

      <div aria-hidden="true" className="hidden border-b bg-muted/70 md:block">
        <div className="grid h-10 grid-cols-[1.25rem_minmax(0,1fr)_9rem_5rem_7rem_8rem_7.5rem] items-center gap-4 px-6 text-eyebrow text-muted-foreground">
          <span />
          <span>Agent</span>
          <span>Date</span>
          <span>Length</span>
          <span>Direction</span>
          <span>Status</span>
          <span />
        </div>
      </div>

      <ul aria-label="Imported calls" className="divide-y">
        {calls.map((c) => {
          const selectableRow = canAnalyze(c);
          const busy = running.has(c.id);
          return (
            <li
              key={c.id}
              className={cn(
                "grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 md:min-h-14 md:grid-cols-[1.25rem_minmax(0,1fr)_9rem_5rem_7rem_8rem_7.5rem] md:px-6",
                selected.has(c.id) && selectableRow && "bg-brand-subtle/40"
              )}
            >
              <input
                type="checkbox"
                className={checkbox}
                aria-label={`Select call from ${formatDate(c.startedAt)}`}
                checked={selectableRow && selected.has(c.id)}
                disabled={!selectableRow || pending}
                onChange={() => toggle(c.id)}
              />
              <div className="min-w-0">
                <p className="truncate text-subheading text-foreground">{c.agentName ?? "Retell agent"}</p>
                <p className="truncate text-meta text-muted-foreground md:hidden">
                  {[formatDate(c.startedAt), c.durationSeconds !== null ? formatDuration(c.durationSeconds) : null].filter(Boolean).join(" · ")}
                </p>
              </div>
              <span className="hidden text-meta text-muted-foreground tabular md:block">
                {formatDate(c.startedAt)}
                <span className="block text-tertiary-foreground">{timeOf(c.startedAt)} UTC</span>
              </span>
              <span className="hidden text-meta text-muted-foreground tabular md:block">
                {c.durationSeconds !== null ? formatDuration(c.durationSeconds) : "—"}
              </span>
              <span className="hidden md:block">
                <Direction value={c.direction} />
              </span>
              <span className="col-start-2 md:col-start-auto">
                <Status status={c.status} analyzable={c.analyzable} />
              </span>
              <span className="col-start-3 row-span-2 row-start-1 flex justify-end md:col-start-auto md:row-span-1 md:row-start-auto">
                <RowAction call={c} busy={busy} disabled={pending} onAnalyze={() => analyze([c.id])} />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Direction({ value }: { value: ImportedCallSummary["direction"] }) {
  if (!value) return <span className="text-muted-foreground">—</span>;
  const Icon = value === "inbound" ? PhoneIncoming : value === "outbound" ? PhoneOutgoing : Globe;
  const label = value === "inbound" ? "Inbound" : value === "outbound" ? "Outbound" : "Web";
  return (
    <span className="inline-flex items-center gap-1.5 text-meta text-muted-foreground">
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}

function Status({ status, analyzable }: { status: ImportedCallStatus; analyzable: boolean }) {
  const pill = "w-fit rounded-full px-2 py-0.5 text-caption";
  if (status === "analyzed") return <DotLabel tone="success" className={cn(pill, "bg-success-subtle text-success")}>Analyzed</DotLabel>;
  if (status === "analyzing") return <DotLabel tone="brand" className={cn(pill, "bg-brand-subtle text-brand-text")}>Analyzing</DotLabel>;
  if (status === "failed") return <DotLabel tone="danger" className={cn(pill, "bg-destructive-subtle text-destructive-text")}>Failed</DotLabel>;
  if (!analyzable) return <span className="text-meta text-tertiary-foreground">Too short</span>;
  return <DotLabel tone="neutral" className={cn(pill, "bg-muted text-muted-foreground")}>Not analyzed</DotLabel>;
}

function RowAction({ call, busy, disabled, onAnalyze }: { call: ImportedCallSummary; busy: boolean; disabled: boolean; onAnalyze: () => void }) {
  if ((call.status === "analyzed" || call.status === "analyzing") && call.analysisId) {
    return (
      <Button asChild variant="ghost" size="sm">
        <Link href={`/analyses/${call.analysisId}`}>
          {call.status === "analyzing" ? <Loader2 className="animate-spin" data-icon="inline-start" /> : null}
          {call.status === "analyzing" ? "Open" : "View report"}
          {call.status === "analyzed" && <ArrowRight data-icon="inline-end" />}
        </Link>
      </Button>
    );
  }
  if (!canAnalyze(call)) return null;
  return (
    <Button variant="secondary" size="sm" onClick={onAnalyze} loading={busy} disabled={disabled && !busy}>
      {call.status === "failed" ? "Run again" : "Analyze"}
    </Button>
  );
}
