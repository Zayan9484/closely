import assert from "node:assert/strict";
import { test } from "node:test";

import { modelOutputJsonSchema } from "@/lib/ai/schema";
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

test("Gemini schema keeps only supported keywords", () => {
  const allowed = new Set([
    "type", "description", "title", "enum", "items", "prefixItems", "minItems", "maxItems",
    "minimum", "maximum", "anyOf", "properties", "additionalProperties", "required", "$defs", "$ref",
  ]);
  const walk = (node: unknown, path: string) => {
    if (Array.isArray(node)) return node.forEach((n, i) => walk(n, `${path}[${i}]`));
    if (!node || typeof node !== "object") return;
    for (const [k, v] of Object.entries(node)) {
      const parentIsMap = path.endsWith(".properties") || path.endsWith(".$defs");
      if (!parentIsMap) assert.ok(allowed.has(k), `unsupported keyword "${k}" at ${path}`);
      walk(v, `${path}.${k}`);
    }
  };
  const schema = modelOutputJsonSchema();
  walk(schema, "$");
  assert.equal(schema.type, "object");
  const required = schema.required as string[];
  for (const key of ["summary", "buying_signals", "objections", "interest", "follow_up_email", "data_quality"]) {
    assert.ok(required.includes(key), key);
  }
  // `timing` is optional in next_steps.
  const nextSteps = (schema.properties as Record<string, { items: { required: string[] } }>).next_steps;
  assert.ok(!nextSteps.items.required.includes("timing"));
});
