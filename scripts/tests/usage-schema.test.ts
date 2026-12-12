import assert from "node:assert/strict";
import { test } from "node:test";

import { countUsage, countUsageWithLedger, effectiveStatus, isMissingTableError, monthWindow, PROCESSING_STALE_MS } from "@/lib/usage";

const now = new Date("2026-12-12T10:00:00Z");
const at = (iso: string) => iso;

test("month window is the UTC calendar month", () => {
  const { start, end } = monthWindow(new Date("2026-12-31T23:59:59Z"));
  assert.equal(start.toISOString(), "2026-12-01T00:00:00.000Z");
  assert.equal(end.toISOString(), "2027-01-01T00:00:00.000Z");
});

test("failed analyses don't consume credit; last month's don't count", () => {
  const rows = [
    { status: "completed", created_at: at("2026-12-01T00:00:00Z") },
    { status: "failed", created_at: at("2026-12-05T00:00:00Z") },
    { status: "processing", created_at: new Date(now.getTime() - 30_000).toISOString() },
    { status: "completed", created_at: at("2026-11-30T23:59:59Z") },
  ];
  assert.equal(countUsage(rows, now), 2);
});

test("stale processing rows are treated as failed and free the credit", () => {
  const stale = { status: "processing", created_at: new Date(now.getTime() - PROCESSING_STALE_MS - 1000).toISOString() };
  assert.equal(effectiveStatus(stale, now), "failed");
  assert.equal(countUsage([stale], now), 0);
});

test("deleted analyses keep consuming credit through the ledger", () => {
  const rows = [
    { id: "a", status: "completed", created_at: "2026-12-02T00:00:00Z" },
    { id: "b", status: "processing", created_at: new Date(now.getTime() - 30_000).toISOString() },
    { id: "c", status: "failed", created_at: "2026-12-03T00:00:00Z" },
  ];
  const events = [
    { analysis_id: "a", created_at: "2026-12-02T00:00:00Z" },
    { analysis_id: null, created_at: "2026-12-04T00:00:00Z" }, // analysis deleted
    { analysis_id: null, created_at: "2026-11-20T00:00:00Z" }, // last month
  ];
  // a (charged once), the deleted one, b in flight; c failed, November ignored.
  assert.equal(countUsageWithLedger(rows, events, now), 3);
  assert.equal(countUsage(rows, now), 2, "row counting alone would hand the deleted credit back");
});

test("completed analyses without an event still count (before backfill)", () => {
  const rows = [{ id: "x", status: "completed", created_at: "2026-12-05T00:00:00Z" }];
  assert.equal(countUsageWithLedger(rows, [], now), 1);
});

test("without the ledger table, counting falls back to rows", () => {
  const rows = [{ id: "x", status: "completed", created_at: "2026-12-05T00:00:00Z" }];
  assert.equal(countUsageWithLedger(rows, null, now), 1);
  assert.ok(isMissingTableError({ code: "PGRST205", message: "Could not find the table 'public.usage_events' in the schema cache" }));
  assert.ok(isMissingTableError({ code: "42P01" }));
  assert.ok(!isMissingTableError({ code: "23505", message: "duplicate key" }));
});
