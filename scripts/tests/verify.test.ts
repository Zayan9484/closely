import assert from "node:assert/strict";
import { test } from "node:test";

import { preprocessTranscript } from "@/lib/ai/preprocess";
import { ModelOutputSchema, QUOTE_MAX_CHARS, type ModelOutput } from "@/lib/ai/schema";
import { normalizeQuote, verifyAnalysis } from "@/lib/ai/verify";

const transcript = [
  "Rep: Thanks for joining. What prompted the call?",
  "Customer: Our hardware support contract ends in September. If that box goes down, dispatch stops.",
  "Rep: Understood. Anyone else involved?",
  "Customer: We also spoke to Stratus Networks last week. Their quote was lower, but they wanted a three-year commitment.",
  "Customer: Honestly, the price you mentioned feels high for us.",
].join("\n");

const { turns } = preprocessTranscript(transcript);
const opts = { model: "test-model", speakerLabelsDetected: true };

function finding(over: Partial<ModelOutput["pain_points"][number]> = {}): ModelOutput["pain_points"][number] {
  return { title: "t", explanation: "e", basis: "stated", confidence: "high", evidence: [], ...over };
}

function output(over: Partial<ModelOutput> = {}): ModelOutput {
  return {
    summary: "s",
    customer_needs: [],
    pain_points: [],
    buying_signals: [],
    objections: [],
    missed_opportunities: [],
    competitor_mentions: [],
    interest: { score: 75, rationale: "r", evidence: [] },
    rep_performance: { strengths: [], improvements: [] },
    next_steps: [],
    follow_up_email: { subject: "s", body: "b" },
    data_quality: { transcript_quality: "good", speaker_labels_detected: false, notes: "" },
    ...over,
  };
}

test("keeps verbatim quotes from the cited turn", () => {
  const r = verifyAnalysis(
    output({
      pain_points: [
        finding({ evidence: [{ turn_id: "T2", speaker: "Customer", quote: "hardware support contract ends in September" }] }),
      ],
    }),
    turns,
    opts
  );
  assert.equal(r.pain_points[0].basis, "stated");
  assert.equal(r.pain_points[0].evidence.length, 1);
  assert.equal(r.meta.quotes_verified, 1);
  assert.equal(r.meta.quotes_total, 1);
});

test("tolerates case, curly quotes, whitespace and wrapping punctuation", () => {
  const open = String.fromCharCode(0x201c);
  const close = String.fromCharCode(0x201d);
  const r = verifyAnalysis(
    output({
      pain_points: [
        finding({
          evidence: [{ turn_id: "t2", speaker: "x", quote: `${open}If that box  goes DOWN, dispatch stops.${close}` }],
        }),
      ],
    }),
    turns,
    opts
  );
  assert.equal(r.pain_points[0].evidence.length, 1);
  assert.equal(r.pain_points[0].evidence[0].turn_id, "T2");
  assert.equal(r.pain_points[0].evidence[0].speaker, "Customer", "speaker comes from the transcript, not the model");
});

test("relocates a real quote cited against the wrong turn", () => {
  const r = verifyAnalysis(
    output({
      buying_signals: [
        { ...finding({ evidence: [{ turn_id: "T1", speaker: "Rep", quote: "spoke to Stratus Networks last week" }] }), strength: "strong" },
      ],
    }),
    turns,
    opts
  );
  assert.equal(r.buying_signals[0].evidence[0].turn_id, "T4");
  assert.equal(r.meta.quotes_relocated, 1);
});

test("drops invented quotes and downgrades the stated finding", () => {
  const r = verifyAnalysis(
    output({
      objections: [
        {
          ...finding({
            title: "Budget approved",
            evidence: [{ turn_id: "T5", speaker: "Customer", quote: "we have budget approved for Q3" }],
          }),
          status: "unresolved",
          suggested_response: "x",
        },
      ],
    }),
    turns,
    opts
  );
  const o = r.objections[0];
  assert.equal(o.evidence.length, 0);
  assert.equal(o.basis, "inferred");
  assert.equal(o.confidence, "low");
  assert.equal(r.meta.findings_downgraded, 1);
  assert.equal(r.meta.quotes_verified, 0);
});

test("paraphrased quotes are not accepted", () => {
  const r = verifyAnalysis(
    output({ pain_points: [finding({ evidence: [{ turn_id: "T5", speaker: "Customer", quote: "the price is too high" }] })] }),
    turns,
    opts
  );
  assert.equal(r.pain_points[0].evidence.length, 0);
  assert.equal(r.pain_points[0].basis, "inferred");
});

test("inferred findings keep their basis even without quotes", () => {
  const r = verifyAnalysis(output({ customer_needs: [finding({ basis: "inferred", confidence: "medium" })] }), turns, opts);
  assert.equal(r.customer_needs[0].basis, "inferred");
  assert.equal(r.customer_needs[0].confidence, "medium");
  assert.equal(r.meta.findings_downgraded, 0);
});

test("drops competitor mentions with no verified evidence", () => {
  const r = verifyAnalysis(
    output({
      competitor_mentions: [
        { competitor: "Stratus Networks", context: "c", sentiment: "neutral", evidence: [{ turn_id: "T4", speaker: "C", quote: "Stratus Networks last week" }] },
        { competitor: "Invented Corp", context: "c", sentiment: "negative", evidence: [{ turn_id: "T4", speaker: "C", quote: "Invented Corp is terrible" }] },
      ],
    }),
    turns,
    opts
  );
  assert.deepEqual(
    r.competitor_mentions.map((c) => c.competitor),
    ["Stratus Networks"]
  );
  assert.equal(r.meta.competitors_dropped, 1);
});

test("rejects trivially short quotes and de-duplicates repeats", () => {
  const r = verifyAnalysis(
    output({
      pain_points: [
        finding({
          evidence: [
            { turn_id: "T2", speaker: "C", quote: "If" },
            { turn_id: "T2", speaker: "C", quote: "dispatch stops" },
            { turn_id: "T2", speaker: "C", quote: "Dispatch stops." },
          ],
        }),
      ],
    }),
    turns,
    opts
  );
  assert.equal(r.pain_points[0].evidence.length, 1);
  assert.equal(r.meta.quotes_total, 3);
  assert.equal(r.meta.quotes_verified, 1);
});

test("interest level is derived from the score, not the model", () => {
  for (const [score, level] of [
    [0, "low"],
    [39, "low"],
    [40, "medium"],
    [69, "medium"],
    [70, "high"],
    [100, "high"],
  ] as const) {
    const r = verifyAnalysis(output({ interest: { score, rationale: "r", evidence: [] } }), turns, opts);
    assert.equal(r.interest.level, level, String(score));
  }
});

test("speaker_labels_detected comes from preprocessing", () => {
  const r = verifyAnalysis(output(), turns, { model: "m", speakerLabelsDetected: true });
  assert.equal(r.data_quality.speaker_labels_detected, true);
  assert.equal(r.meta.model, "m");
});

test("over-long verbatim quotes are trimmed to a verbatim prefix", () => {
  const long = "word ".repeat(120).trim();
  const t = preprocessTranscript(`Rep: hi there\nCustomer: ${long}`).turns;
  const r = verifyAnalysis(
    output({ pain_points: [finding({ evidence: [{ turn_id: "T2", speaker: "C", quote: long }] })] }),
    t,
    opts
  );
  const q = r.pain_points[0].evidence[0].quote;
  assert.ok(q.length <= QUOTE_MAX_CHARS);
  assert.ok(long.startsWith(q));
});

test("normalizeQuote strips wrapping punctuation only", () => {
  assert.equal(normalizeQuote(' "Hello, World!" '), "hello, world");
});

test("the model output schema accepts a minimal valid object", () => {
  assert.equal(ModelOutputSchema.safeParse(output()).success, true);
  assert.equal(ModelOutputSchema.safeParse({ ...output(), interest: { score: 140, rationale: "r", evidence: [] } }).success, false);
});
