import assert from "node:assert/strict";
import { test } from "node:test";

import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import { computeMetrics, countQuestions, countWords } from "@/lib/ai/metrics";
import { preprocessTranscript } from "@/lib/ai/preprocess";
import {
  AnalysisResultSchema,
  CoachAgentSchema,
  DealAgentSchema,
  deriveCallScore,
  DynamicsAgentSchema,
  type CoachAgentOutput,
  type DynamicsAgentOutput,
  type ModelOutput,
} from "@/lib/ai/schema";
import { cleanSegments, verifyAnalysis } from "@/lib/ai/verify";

const transcript = [
  "Rep: Thanks for joining. What prompted the call?",
  "Customer: Our hardware support contract ends in September. If that box goes down, dispatch stops.",
  "Rep: Understood. Who else is involved in the decision?",
  "Customer: Our CFO signs off. We also spoke to Stratus Networks last week.",
  "Customer: Honestly, the price you mentioned feels high for us.",
].join("\n");
const pre = preprocessTranscript(transcript);
const speakers = [
  { label: "Rep", role: "rep" as const },
  { label: "Customer", role: "customer" as const },
];

function base(): ModelOutput {
  return {
    summary: "s",
    customer_needs: [],
    pain_points: [],
    buying_signals: [],
    objections: [],
    missed_opportunities: [],
    competitor_mentions: [],
    interest: { score: 60, rationale: "r", evidence: [] },
    rep_performance: { strengths: [], improvements: [] },
    next_steps: [],
    follow_up_email: { subject: "s", body: "b" },
    data_quality: { transcript_quality: "good", speaker_labels_detected: true, notes: "" },
  };
}

const dim = (score: number, quote?: string) => ({
  score,
  rationale: "r",
  evidence: quote ? [{ turn_id: "T1", speaker: "Rep", quote }] : [],
});

function coach(): CoachAgentOutput {
  return {
    dimensions: {
      discovery: dim(8, "What prompted the call"),
      active_listening: dim(6),
      value_communication: dim(5),
      objection_handling: dim(4, "an invented quote that is not there"),
      next_steps: dim(2),
    },
    coaching_summary: "c",
    rep_performance: { strengths: [], improvements: [] },
    missed_opportunities: [],
    questions_to_ask: [{ question: "q", why: "w" }],
  };
}

function dynamics(): DynamicsAgentOutput {
  const q = (status: "confirmed" | "partial" | "unknown", quote?: string) => ({
    status,
    summary: "s",
    evidence: quote ? [{ turn_id: "T4", speaker: "Customer", quote }] : [],
    next_question: "n",
  });
  return {
    sentiment: {
      overall: "mixed",
      outcome: "neutral",
      outcome_rationale: "r",
      segments: [
        { start_turn: "T4", end_turn: "T5", label: "Pricing", score: -40, note: "n" },
        { start_turn: "t1", end_turn: "T3", label: "Intro", score: 30, note: "n" },
        { start_turn: "T9", end_turn: "T12", label: "Ghost", score: 10, note: "n" },
      ],
    },
    key_moments: [
      { type: "negative", title: "Price pushback", evidence: [{ turn_id: "T5", speaker: "Customer", quote: "the price you mentioned feels high" }] },
      { type: "positive", title: "Made up", evidence: [{ turn_id: "T2", speaker: "Customer", quote: "we love your product" }] },
    ],
    qualification: {
      budget: q("confirmed"),
      authority: q("confirmed", "Our CFO signs off"),
      need: q("partial"),
      timeline: q("unknown"),
    },
    risks: [{ title: "Competitor", severity: "high", explanation: "e", mitigation: "m", evidence: [] }],
    stakeholders: [
      { name: "CFO", title: "CFO", side: "customer", buying_role: "decision_maker", stance: "unknown", present: false, evidence: [{ turn_id: "T4", speaker: "Customer", quote: "Our CFO signs off" }] },
      { name: "Invented Person", title: "", side: "customer", buying_role: "champion", stance: "supportive", present: false, evidence: [] },
    ],
  };
}

test("countWords and countQuestions", () => {
  assert.equal(countWords("  one two  three "), 3);
  assert.equal(countWords(""), 0);
  assert.equal(countQuestions("Why? Really?? ok"), 2);
});

test("computeMetrics splits talk share by side and counts questions", () => {
  const m = computeMetrics(pre.turns, speakers, pre.speakerLabelsDetected);
  assert.equal(m.total_turns, 5);
  const rep = m.speakers.find((s) => s.role === "rep")!;
  const customer = m.speakers.find((s) => s.role === "customer")!;
  assert.equal(rep.questions, 2);
  assert.equal(customer.turns, 3);
  assert.ok(m.talk_share);
  assert.equal(Math.round(m.talk_share.rep + m.talk_share.customer + m.talk_share.other), 100);
  assert.ok(m.talk_share.customer > m.talk_share.rep);
  assert.equal(m.talk_timeline?.length, 5);
  const words = m.talk_timeline!.reduce((n, s) => n + s.rep + s.customer + s.other, 0);
  assert.equal(words, m.total_words);
});

test("computeMetrics has no talk share without speaker labels", () => {
  const plain = preprocessTranscript("We talked about the migration and the budget for next year.\nIt went fine overall.");
  const m = computeMetrics(plain.turns, [], plain.speakerLabelsDetected);
  assert.equal(m.talk_share, null);
  assert.equal(m.talk_timeline, null);
});

test("unclassified speakers count as other", () => {
  const m = computeMetrics(pre.turns, [{ label: "rep", role: "rep" }], pre.speakerLabelsDetected);
  assert.equal(m.speakers.find((s) => s.label === "Customer")?.role, "other");
  assert.equal(m.speakers.find((s) => s.label === "Rep")?.role, "rep", "labels match case-insensitively");
});

test("deriveCallScore is the mean of the dimensions x10", () => {
  assert.equal(deriveCallScore(coach().dimensions), 50);
});

test("cleanSegments drops unknown turns and orders by position", () => {
  const segs = cleanSegments(dynamics().sentiment.segments, pre.turns);
  assert.deepEqual(
    segs.map((s) => `${s.start_turn}-${s.end_turn}`),
    ["T1-T3", "T4-T5"]
  );
});

test("verifyAnalysis verifies v2 agent evidence and records agent status", () => {
  const r = verifyAnalysis(base(), pre.turns, { model: "m", speakerLabelsDetected: true }, {
    speakers,
    coach: coach(),
    dynamics: dynamics(),
    metrics: computeMetrics(pre.turns, speakers, true),
  });
  assert.equal(r.call_score?.score, 50);
  assert.equal(r.call_score?.dimensions.discovery.evidence.length, 1);
  assert.equal(r.call_score?.dimensions.objection_handling.evidence.length, 0, "invented quote dropped");
  assert.equal(r.key_moments?.length, 1, "moment without a verified quote dropped");
  assert.equal(r.qualification?.budget.status, "partial", "confirmed without evidence downgraded");
  assert.equal(r.qualification?.authority.status, "confirmed");
  assert.equal(r.risks?.length, 1, "risks may rest on missing information");
  assert.deepEqual(r.meta.agents, { deal: "ok", coach: "ok", dynamics: "ok" });
  assert.ok(AnalysisResultSchema.safeParse(r).success);
});

test("customer questions and stakeholders need a verified quote", () => {
  const r = verifyAnalysis(base(), pre.turns, { model: "m", speakerLabelsDetected: true }, {
    speakers,
    customer_questions: [
      { question: "Price?", status: "unanswered", answer_summary: "a", evidence: [{ turn_id: "T5", speaker: "Customer", quote: "the price you mentioned feels high" }] },
      { question: "Made up?", status: "answered", answer_summary: "a", evidence: [{ turn_id: "T2", speaker: "Customer", quote: "do you offer discounts" }] },
    ],
    coach: null,
    dynamics: dynamics(),
  });
  assert.equal(r.customer_questions?.length, 1);
  assert.deepEqual(r.stakeholders?.map((s) => s.name), ["CFO"]);
  assert.ok(AnalysisResultSchema.safeParse(r).success);
});

test("failed optional agents are recorded and leave their sections out", () => {
  const r = verifyAnalysis(base(), pre.turns, { model: "m", speakerLabelsDetected: true }, { speakers, coach: null, dynamics: null });
  assert.deepEqual(r.meta.agents, { deal: "ok", coach: "failed", dynamics: "failed" });
  assert.equal(r.call_score, undefined);
  assert.equal(r.sentiment, undefined);
  assert.ok(AnalysisResultSchema.safeParse(r).success);
});

test("v1 results without v2 fields still parse", () => {
  const r = verifyAnalysis(base(), pre.turns, { model: "m", speakerLabelsDetected: true });
  assert.equal(r.meta.agents, undefined);
  assert.ok(AnalysisResultSchema.safeParse(r).success);
});

test("agent schemas convert to strict JSON Schema for Claude structured outputs", () => {
  for (const schema of [DealAgentSchema, CoachAgentSchema, DynamicsAgentSchema]) {
    const format = betaZodOutputFormat(schema) as unknown as { type: string; schema: unknown };
    assert.equal(format.type, "json_schema");
    // Every object is closed (additionalProperties: false), as structured outputs require.
    const walk = (node: unknown): void => {
      if (Array.isArray(node)) return node.forEach(walk);
      if (!node || typeof node !== "object") return;
      const o = node as Record<string, unknown>;
      if (o.type === "object" && o.properties) assert.equal(o.additionalProperties, false);
      Object.values(o).forEach(walk);
    };
    walk(format.schema);
  }
  // next_steps[].timing stays optional.
  const deal = betaZodOutputFormat(DealAgentSchema) as unknown as {
    schema: { properties: { next_steps: { items: { required: string[] } } } };
  };
  assert.ok(!deal.schema.properties.next_steps.items.required.includes("timing"));
});
