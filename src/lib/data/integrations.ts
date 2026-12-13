import "server-only";

import { io } from "next/cache";

import { requireUser } from "@/lib/auth";
import { PAGE_SIZE } from "@/lib/data";
import { previewImportedCalls } from "@/lib/data/preview-data";
import {
  IMPORTED_CALL_FILTERS,
  type ImportedCallFilter,
  type ImportedCallPage,
  type ImportedCallStatus,
  type ImportedCallSummary,
  type RetellConnection,
} from "@/lib/data/types";
import { isPreviewMode } from "@/lib/preview";
import { createClient } from "@/lib/supabase/server";
import { TRANSCRIPT_MIN_CHARS } from "@/lib/transcript";
import { effectiveStatus, PROCESSING_STALE_MS } from "@/lib/usage";

/**
 * Retell connection and imported calls, read with the user's own session
 * (RLS). The integrations query names its columns: the encrypted key column
 * isn't granted to signed-in users at all (migration 0008).
 */

export async function getRetellConnection(): Promise<RetellConnection> {
  if (isPreviewMode()) return { status: "preview" };
  const user = await requireUser();
  const supabase = await createClient();
  const [{ data, error }, { count }] = await Promise.all([
    supabase.from("integrations").select("connected_at, last_synced_at, last_sync_count").eq("user_id", user.id).eq("provider", "retell").maybeSingle(),
    supabase.from("imported_calls").select("id", { count: "exact", head: true }).eq("provider", "retell"),
  ]);
  if (error) throw new Error("Couldn't load your integrations.");
  if (!data) return { status: "disconnected" };
  return {
    status: "connected",
    connectedAt: data.connected_at as string,
    lastSyncedAt: (data.last_synced_at as string | null) ?? null,
    lastSyncCount: (data.last_sync_count as number | null) ?? null,
    importedCount: count ?? 0,
  };
}

export function parseCallFilter(value: unknown): ImportedCallFilter {
  return IMPORTED_CALL_FILTERS.includes(value as ImportedCallFilter) ? (value as ImportedCallFilter) : "all";
}

type CallRow = {
  id: string;
  agent_name: string | null;
  started_at: string;
  duration_seconds: number | null;
  direction: string | null;
  transcript_chars: number | null;
  analysis_id: string | null;
  analysis: { status: string; created_at: string; processing_stage: string | null; analysis_started_at: string | null } | null;
};

function callStatus(row: CallRow, at: Date): ImportedCallStatus {
  if (!row.analysis) return "not_analyzed";
  const status = effectiveStatus(row.analysis, at);
  return status === "completed" ? "analyzed" : status === "processing" ? "analyzing" : "failed";
}

function toSummary(row: CallRow, at: Date): ImportedCallSummary {
  return {
    id: row.id,
    agentName: row.agent_name,
    startedAt: row.started_at,
    durationSeconds: row.duration_seconds,
    direction: row.direction === "inbound" || row.direction === "outbound" || row.direction === "web" ? row.direction : null,
    status: callStatus(row, at),
    analysisId: row.analysis ? row.analysis_id : null,
    analyzable: (row.transcript_chars ?? 0) >= TRANSCRIPT_MIN_CHARS,
  };
}

export async function listImportedCalls({ page = 1, filter = "all" }: { page?: number; filter?: ImportedCallFilter } = {}): Promise<ImportedCallPage> {
  await io();
  const at = new Date();
  const current = Math.max(1, Math.floor(page) || 1);

  if (isPreviewMode()) {
    const all = previewImportedCalls(at).filter((c) => filter === "all" || c.status === filter);
    return {
      items: all.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE),
      page: current,
      pageCount: Math.max(1, Math.ceil(all.length / PAGE_SIZE)),
      total: all.length,
      filter,
    };
  }

  await requireUser();
  const supabase = await createClient();
  const embed = filter === "all" || filter === "not_analyzed" ? "analysis:analyses" : "analysis:analyses!inner";
  let query = supabase
    .from("imported_calls")
    .select(`id, agent_name, started_at, duration_seconds, direction, transcript_chars, analysis_id, ${embed}(status, created_at, processing_stage, analysis_started_at)`, {
      count: "exact",
    })
    .eq("provider", "retell");

  // A 'processing' analysis older than the stale limit counts as failed (src/lib/usage.ts).
  const staleBefore = new Date(at.getTime() - PROCESSING_STALE_MS).toISOString();
  if (filter === "not_analyzed") query = query.is("analysis_id", null);
  else if (filter === "analyzed") query = query.eq("analysis.status", "completed");
  else if (filter === "analyzing") query = query.eq("analysis.status", "processing").gte("analysis.analysis_started_at", staleBefore);
  else if (filter === "failed")
    query = query.or(`status.eq.failed,and(status.eq.processing,analysis_started_at.lt.${staleBefore})`, { referencedTable: "analysis" });

  const from = (current - 1) * PAGE_SIZE;
  const { data, error, count } = await query.order("started_at", { ascending: false }).range(from, from + PAGE_SIZE - 1);
  if (error) throw new Error("Couldn't load your calls.");
  const total = count ?? 0;
  return {
    items: ((data ?? []) as unknown as CallRow[]).map((r) => toSummary(r, at)),
    page: current,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    total,
    filter,
  };
}
