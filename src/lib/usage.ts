/**
 * Usage rules (pure functions, unit-tested).
 *
 * - The allowance is per calendar month in UTC.
 * - Failed analyses don't consume credit.
 * - A row stuck in `processing` longer than PROCESSING_STALE_MS is treated as
 *   failed: the request that created it was cut off before it could record
 *   the failure, so it must not hold a credit forever.
 */

/** Longer than the 60s action limit, with headroom. */
export const PROCESSING_STALE_MS = 3 * 60 * 1000;

export type UsageRow = { status: string; created_at: string };

export function monthWindow(at: Date): { start: Date; end: Date } {
  return {
    start: new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), 1)),
    end: new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth() + 1, 1)),
  };
}

export function isStaleProcessing(row: UsageRow, now: Date): boolean {
  return row.status === "processing" && now.getTime() - new Date(row.created_at).getTime() > PROCESSING_STALE_MS;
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
