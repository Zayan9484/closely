import assert from "node:assert/strict";
import { test } from "node:test";

import { countUsage, effectiveStatus, monthWindow, PROCESSING_STALE_MS } from "@/lib/usage";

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
