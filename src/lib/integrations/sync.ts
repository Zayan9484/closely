import "server-only";

import { decryptSecret } from "@/lib/integrations/crypto";
import { getCall, listCalls } from "@/lib/integrations/retell";
import {
  importedCallRow,
  LIST_PAGE_SIZE,
  listAllPages,
  selectNewCalls,
  SYNC_MAX_CALLS,
  SYNC_MAX_PAGES,
  syncWindow,
  type ImportedCallInsert,
} from "@/lib/integrations/retell-calls";
import type { createAdminClient } from "@/lib/supabase/admin";

type Admin = ReturnType<typeof createAdminClient>;

/** Stop starting new work after this long; the action's route allows 300 s. */
const SYNC_BUDGET_MS = 200_000;
/** Calls fetched in parallel. */
const FETCH_CONCURRENCY = 5;

export type SyncOutcome = {
  imported: number;
  /** Ended calls fetched but skipped: no transcript. */
  skipped: number;
  /** More new calls are waiting (cap or time budget reached). */
  more: boolean;
};

/** This user's Retell key, decrypted. Null when not connected. Throws IntegrationKeyError when it can't be decrypted. */
export async function loadRetellKey(admin: Admin, userId: string): Promise<string | null> {
  const { data, error } = await admin
    .from("integrations")
    .select("encrypted_key")
    .eq("user_id", userId)
    .eq("provider", "retell")
    .maybeSingle();
  if (error) throw new Error("integration lookup failed");
  return data ? decryptSecret(data.encrypted_key as string, userId) : null;
}

async function knownIds(admin: Admin, userId: string, ids: string[]): Promise<Set<string>> {
  const known = new Set<string>();
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await admin
      .from("imported_calls")
      .select("external_id")
      .eq("user_id", userId)
      .eq("provider", "retell")
      .in("external_id", ids.slice(i, i + 200));
    if (error) throw new Error("imported call lookup failed");
    for (const row of data ?? []) known.add(row.external_id as string);
  }
  return known;
}

/**
 * Imports ended Retell calls from the last 90 days that aren't imported yet,
 * newest first, up to 200 per run. Never analyzes anything. Safe to re-run:
 * rows are unique per (user, provider, call id).
 */
export async function syncRetellCalls(admin: Admin, userId: string, apiKey: string, now = new Date()): Promise<SyncOutcome> {
  const started = Date.now();
  const outOfTime = () => Date.now() - started > SYNC_BUDGET_MS;
  const [from, to] = syncWindow(now);

  const listed = await listAllPages((paginationKey) => listCalls(apiKey, { from, to, limit: LIST_PAGE_SIZE, paginationKey }), {
    maxPages: SYNC_MAX_PAGES,
    shouldStop: outOfTime,
  });
  const known = await knownIds(admin, userId, [...new Set(listed.items.map((c) => c.call_id).filter(Boolean))]);
  const candidates = selectNewCalls(listed.items, known, SYNC_MAX_CALLS + 1);
  const toFetch = candidates.slice(0, SYNC_MAX_CALLS);

  let imported = 0;
  let skipped = 0;
  let next = 0;
  let stopped = false;

  async function save(rows: ImportedCallInsert[]) {
    if (!rows.length) return;
    const { data, error } = await admin
      .from("imported_calls")
      .upsert(rows, { onConflict: "user_id,provider,external_id", ignoreDuplicates: true })
      .select("id");
    if (error) throw new Error(`imported call insert failed code=${error.code ?? "n/a"}`);
    imported += data?.length ?? 0;
  }

  async function worker() {
    const batch: ImportedCallInsert[] = [];
    while (next < toFetch.length) {
      if (outOfTime()) {
        stopped = true;
        break;
      }
      const call = toFetch[next++];
      const full = await getCall(apiKey, call.call_id);
      const row = importedCallRow(full, userId);
      if (row) batch.push(row);
      else skipped++;
      if (batch.length >= 10) await save(batch.splice(0));
    }
    await save(batch);
  }

  await Promise.all(Array.from({ length: FETCH_CONCURRENCY }, worker));

  await admin
    .from("integrations")
    .update({ last_synced_at: new Date().toISOString(), last_sync_count: imported })
    .eq("user_id", userId)
    .eq("provider", "retell");

  return { imported, skipped, more: stopped || !listed.complete || candidates.length > SYNC_MAX_CALLS };
}
