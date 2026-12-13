/**
 * Usage rules (pure functions, unit-tested).
 *
 * - The allowance is per calendar month in UTC.
 * - Failed analyses don't consume credit.
 * - A row stuck in `processing` longer than PROCESSING_STALE_MS (5.5 min) is treated as
 *   failed: the request that created it was cut off before it could record
 *   the failure, so it must not hold a credit forever. The clock starts when
 *   the agents started (analysis_started_at), or at creation for older rows.
 * - A recording still waiting for its transcript (processing_stage
 *   'transcribing') counts as failed after TRANSCRIBING_STALE_MS (45 min). Once
 *   claimed for analysis (analysis_started_at set), the 5.5-minute rule applies.
 * - Deleting an analysis doesn't give the credit back: a completed analysis
 *   writes a usage event (table `usage_events`, migration 0003) that stays
 *   after the analysis is deleted.
 */

/**
 * When a `processing` row counts as failed. The analysis runs in after()
 * within the route's maxDuration of 300s (Vercel Hobby's maximum), which
 * stops it for good; its own budget is 240s. 5.5 minutes = 300s + 30s margin.
 */
export const PROCESSING_STALE_MS = 330 * 1000;

/**
 * When a recording waiting for its transcript counts as failed. Transcribing
 * a 90-minute recording usually takes a few minutes; 45 minutes covers a
 * provider backlog without holding a credit forever.
 */
export const TRANSCRIBING_STALE_MS = 45 * 60 * 1000;

export type UsageRow = {
  id?: string;
  status: string;
  created_at: string;
  processing_stage?: string | null;
  analysis_started_at?: string | null;
};
/** A credit consumed (usage_events row). analysis_id is null once the analysis was deleted. */
export type UsageEvent = { analysis_id: string | null; created_at: string };

export function monthWindow(at: Date): { start: Date; end: Date } {
  return {
    start: new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), 1)),
    end: new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth() + 1, 1)),
  };
}

export function isStaleProcessing(row: UsageRow, now: Date): boolean {
  if (row.status !== "processing") return false;
  // Still waiting for the transcript (not yet claimed for analysis).
  if (row.processing_stage === "transcribing" && !row.analysis_started_at) {
    return now.getTime() - new Date(row.created_at).getTime() > TRANSCRIBING_STALE_MS;
  }
  const started = new Date(row.analysis_started_at ?? row.created_at).getTime();
  return now.getTime() - started > PROCESSING_STALE_MS;
}

/** The status to show and count: stale `processing` rows become `failed`. */
export function effectiveStatus(row: UsageRow, now: Date): "processing" | "completed" | "failed" {
  if (isStaleProcessing(row, now)) return "failed";
  return row.status === "completed" || row.status === "processing" ? row.status : "failed";
}

/** Number of analyses that count against this month's allowance. */
export function countUsage(rows: UsageRow[], now: Date): number {
  const { start, end } = monthWindow(now);
  return rows.filter((r) => {
    const t = new Date(r.created_at).getTime();
    return t >= start.getTime() && t < end.getTime() && effectiveStatus(r, now) !== "failed";
  }).length;
}

/**
 * Credits used this month, from the ledger: every usage event this month
 * (including deleted analyses), plus analyses that count but have no event
 * yet (still processing, or completed before the ledger existed). Without
 * the ledger (`events` is null: migration 0003 not applied yet), falls back
 * to counting existing rows.
 */
export function countUsageWithLedger(rows: UsageRow[], events: UsageEvent[] | null, now: Date): number {
  if (!events) return countUsage(rows, now);
  const { start, end } = monthWindow(now);
  const inMonth = (iso: string) => {
    const t = new Date(iso).getTime();
    return t >= start.getTime() && t < end.getTime();
  };
  const monthEvents = events.filter((e) => inMonth(e.created_at));
  const charged = new Set(monthEvents.map((e) => e.analysis_id).filter((id): id is string => Boolean(id)));
  const uncharged = rows.filter((r) => inMonth(r.created_at) && effectiveStatus(r, now) !== "failed" && !(r.id && charged.has(r.id)));
  return monthEvents.length + uncharged.length;
}

/** True when a Supabase error means the usage_events table doesn't exist yet. */
export function isMissingTableError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === "42P01" || error.code === "PGRST205" || /usage_events/.test(error.message ?? "") && /does not exist|schema cache/.test(error.message ?? "");
}
