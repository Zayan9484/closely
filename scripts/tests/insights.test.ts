import assert from "node:assert/strict";
import { test } from "node:test";

import { preprocessTranscript } from "@/lib/ai/preprocess";
import type { AnalysisResult } from "@/lib/ai/schema";
import { getPreviewReport } from "@/lib/data/preview-reports";
import { conversationStats, dealHealth, healthBand, HEALTH_WEIGHTS, speakerTimeline, talkVerdict, topicShares } from "@/lib/insights";

const pre = preprocessTranscript(
  [
    "Rep: Thanks for joining. What prompted the call?",
    "Customer: Our hardware support contract ends in September and dispatch stops if that box goes down.",
    "Rep: Who else is involved?",
    "Customer: Our CFO signs off.",
  ].join("\n")
);
const speakers = [
  { label: "Rep", role: "rep" as const },
  { label: "Customer", role: "customer" as const },
];

test("health weights add up to 1", () => {
  const sum = Object.values(HEALTH_WEIGHTS).reduce((a, b) => a + b, 0);
  assert.equal(Math.round(sum * 1000), 1000);
});

test("deal health combines interest, BANT, outcome and risks", () => {
  const r = getPreviewReport("cloud-migration-discovery")!.result;
  const h = dealHealth(r)!;
  assert.ok(h.score >= 0 && h.score <= 100);
  assert.equal(h.factors.length, 4);
  const expected = Math.round(h.factors.reduce((n, f) => n + f.value * f.weight, 0) * 100);
  assert.equal(h.score, expected);
  assert.equal(h.band, healthBand(h.score));
});

test("deal health is null without v2 sections", () => {
  const r = { ...getPreviewReport("cloud-migration-discovery")!.result, qualification: undefined } as AnalysisResult;
  assert.equal(dealHealth(r), null);
});

test("bands: 70+ healthy, 45–69 attention, below 45 at risk", () => {
  assert.equal(healthBand(70), "healthy");
  assert.equal(healthBand(69), "attention");
  assert.equal(healthBand(45), "attention");
  assert.equal(healthBand(44), "at_risk");
});

test("conversation stats count switches, monologues and questions by side", () => {
  const s = conversationStats(pre.turns, speakers)!;
  assert.equal(s.repQuestions, 2);
  assert.equal(s.customerQuestions, 0);
  assert.ok(s.longestCustomerStorySec > s.longestRepMonologueSec);
  assert.ok(s.interactivity > 0);
  assert.equal(conversationStats(pre.turns, []), null);
});

test("talk verdict uses the 35–45% recommended rep share", () => {
  assert.equal(talkVerdict(40).status, "ok");
  assert.equal(talkVerdict(52).status, "high");
  assert.equal(talkVerdict(30).status, "low");
});

test("topic shares sum to ~100 and merge repeated labels", () => {
  const shares = topicShares(
    [
      { start_turn: "T1", end_turn: "T2", label: "Pain", score: 0, note: "" },
      { start_turn: "T3", end_turn: "T3", label: "People", score: 0, note: "" },
      { start_turn: "T4", end_turn: "T4", label: "Pain", score: 0, note: "" },
    ],
    pre.turns
  );
  assert.deepEqual(shares.map((s) => s.label), ["Pain", "People"]);
  assert.equal(Math.round(shares.reduce((n, s) => n + s.share, 0)), 100);
});

test("speaker timeline covers the whole call in order", () => {
  const tl = speakerTimeline(pre.turns, speakers);
  assert.equal(tl.length, 4);
  assert.equal(tl[0].start, 0);
  const last = tl[tl.length - 1];
  assert.ok(Math.abs(last.start + last.width - 1) < 1e-9);
  assert.deepEqual(tl.map((t) => t.role), ["rep", "customer", "rep", "customer"]);
});
