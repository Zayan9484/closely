import { z } from "zod";

import { interestLevel } from "@/lib/interest";

/**
 * Analysis result schema: the single source of truth.
 *
 * `ModelOutputSchema` is what Gemini must return (converted to JSON Schema
 * for structured output). `AnalysisResultSchema` is what we store: the model
 * output after evidence verification, plus fields derived in code (interest
 * level, data-quality flags we know for certain) and verification metadata.
 *
 * Bump PROMPT_VERSION whenever this schema or the prompt changes.
 */
export const PROMPT_VERSION = "2026-12-v1";

/** Maximum length of one evidence quote, in characters. */
export const QUOTE_MAX_CHARS = 300;

const text = (description: string) => z.string().describe(description);

export const EvidenceSchema = z.object({
  turn_id: text('Turn ID from the numbered transcript, e.g. "T12".'),
  speaker: text("Speaker label of that turn, as written in the transcript."),
  quote: text(
    `Copied VERBATIM from the cited turn: an exact contiguous substring, no paraphrasing, at most ${QUOTE_MAX_CHARS} characters.`
  ),
});

const findingShape = {
  title: text("Short, specific headline (max ~12 words)."),
  explanation: text(
    "1–2 sentences. For 'inferred' findings, say what in the conversation the interpretation is based on."
  ),
  basis: z
    .enum(["stated", "inferred"])
    .describe("'stated' = the customer said it (needs ≥1 verbatim quote). 'inferred' = your interpretation."),
  confidence: z.enum(["high", "medium", "low"]),
  evidence: z.array(EvidenceSchema),
};

export const FindingSchema = z.object(findingShape);

/**
 * Array limits are enforced in code (capModelOutput), not in the JSON Schema:
 * Gemini rejects schemas with maxItems on nested arrays ("too many states
 * for serving").
 */
export const LIMITS = {
  findings: 6,
  evidencePerItem: 3,
  repPerformance: 4,
  nextSteps: 6,
} as const;

export const ModelOutputSchema = z.object({
  summary: text("2–3 factual sentences about what was discussed. No speculation."),
  customer_needs: z.array(FindingSchema),
  pain_points: z.array(FindingSchema),
  buying_signals: z
    .array(z.object({ ...findingShape, strength: z.enum(["strong", "moderate", "weak"]) })),
  objections: z
    .array(
      z.object({
        ...findingShape,
        status: z.enum(["resolved", "partially_resolved", "unresolved"]),
        suggested_response: text("How the rep could address it, grounded in what was said."),
      })
    ),
  missed_opportunities: z
    .array(z.object({ ...findingShape, recommendation: text("A concrete action for the rep.") })),
  competitor_mentions: z
    .array(
      z.object({
        competitor: text("Competitor name exactly as mentioned."),
        context: text("What was said about them, in one sentence."),
        sentiment: z.enum(["positive", "neutral", "negative"]).describe("The customer's sentiment toward them."),
        evidence: z.array(EvidenceSchema),
      })
    ),
  interest: z.object({
    score: z.number().int().min(0).max(100).describe("Customer interest 0–100."),
    rationale: text("Why this score, referring to the conversation."),
    evidence: z.array(EvidenceSchema),
  }),
  rep_performance: z.object({
    strengths: z.array(FindingSchema),
    improvements: z.array(FindingSchema),
  }),
  next_steps: z
    .array(
      z.object({
        action: text("A concrete next step."),
        owner: z.enum(["rep", "customer", "both"]),
        timing: text("Only if a timeframe was actually discussed.").optional(),
        rationale: text("Why, tied to the conversation."),
      })
    ),
  follow_up_email: z.object({
    subject: text("Email subject line."),
    body: text("Plain-text email body. Only reference things actually discussed."),
  }),
  data_quality: z.object({
    transcript_quality: z.enum(["good", "partial", "poor"]),
    speaker_labels_detected: z.boolean(),
    notes: text("Problems with the input, e.g. not a sales conversation, too short, garbled. Empty if none."),
  }),
});

export type ModelOutput = z.infer<typeof ModelOutputSchema>;
export type Evidence = z.infer<typeof EvidenceSchema>;
export type Finding = z.infer<typeof FindingSchema>;

export const VerificationMetaSchema = z.object({
  quotes_total: z.number().int(),
  quotes_verified: z.number().int(),
  /** Quotes found verbatim, but in a different turn than the model cited. */
  quotes_relocated: z.number().int(),
  /** 'stated' findings downgraded to 'inferred' for lack of a verified quote. */
  findings_downgraded: z.number().int(),
  /** Competitor mentions dropped because no quote could be verified. */
  competitors_dropped: z.number().int(),
  prompt_version: z.string(),
  model: z.string(),
});

export type VerificationMeta = z.infer<typeof VerificationMetaSchema>;

/** What's stored in `analyses.result`. */
export const AnalysisResultSchema = ModelOutputSchema.extend({
  interest: ModelOutputSchema.shape.interest.extend({ level: z.enum(["low", "medium", "high"]) }),
  meta: VerificationMetaSchema,
});

export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;

/** Applies LIMITS to a parsed model output (keeps the first N items of each list). */
export function capModelOutput(o: ModelOutput): ModelOutput {
  const ev = <T extends { evidence: Evidence[] }>(x: T): T => ({ ...x, evidence: x.evidence.slice(0, LIMITS.evidencePerItem) });
  const list = <T extends { evidence: Evidence[] }>(xs: T[], n: number = LIMITS.findings) => xs.slice(0, n).map(ev);
  return {
    ...o,
    customer_needs: list(o.customer_needs),
    pain_points: list(o.pain_points),
    buying_signals: list(o.buying_signals),
    objections: list(o.objections),
    missed_opportunities: list(o.missed_opportunities),
    competitor_mentions: list(o.competitor_mentions),
    interest: ev(o.interest),
    rep_performance: {
      strengths: list(o.rep_performance.strengths, LIMITS.repPerformance),
      improvements: list(o.rep_performance.improvements, LIMITS.repPerformance),
    },
    next_steps: o.next_steps.slice(0, LIMITS.nextSteps),
  };
}

/** Interest level is derived from the score in code, never taken from the model. */
export function withDerivedLevel(interest: ModelOutput["interest"]): AnalysisResult["interest"] {
  return { ...interest, level: interestLevel(interest.score) };
}

// ---------------------------------------------------------------------------
// JSON Schema for Gemini structured output

/**
 * Keywords we send to Gemini's structured output; everything else is
 * stripped. minItems/maxItems are deliberately excluded (see LIMITS).
 */
const SUPPORTED_KEYWORDS = new Set([
  "type",
  "description",
  "title",
  "enum",
  "items",
  "prefixItems",
  "minimum",
  "maximum",
  "anyOf",
  "properties",
  "additionalProperties",
  "required",
  "$defs",
  "$ref",
]);

function stripUnsupported(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(stripUnsupported);
  if (!node || typeof node !== "object") return node;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node)) {
    if (!SUPPORTED_KEYWORDS.has(key)) continue;
    if (key === "properties" || key === "$defs") {
      out[key] = Object.fromEntries(
        Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, stripUnsupported(v)])
      );
    } else {
      out[key] = stripUnsupported(value);
    }
  }
  return out;
}

export function modelOutputJsonSchema(): Record<string, unknown> {
  return stripUnsupported(z.toJSONSchema(ModelOutputSchema, { target: "draft-2020-12" })) as Record<
    string,
    unknown
  >;
}
