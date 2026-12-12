import { z } from "zod";

import { interestLevel } from "@/lib/interest";

/**
 * Analysis result schema: the single source of truth.
 *
 * `ModelOutputSchema` is the combined model output (each agent returns part of it).
 * `AnalysisResultSchema` is what we store: the model
 * output after evidence verification, plus fields derived in code (interest
 * level, data-quality flags we know for certain) and verification metadata.
 *
 * Since v2 the model output comes from three agents that run in parallel
 * (see analyze.ts): the deal analyst (required), the coach and the deal
 * dynamics analyst (optional; their sections are marked unavailable if they
 * fail). Their outputs are merged into one stored result.
 *
 * Bump PROMPT_VERSION whenever this schema or the prompts change.
 */
export const PROMPT_VERSION = "2026-12-v3";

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
 * Array limits are enforced in code (capModelOutput and the agent caps), not
 * in the JSON Schema: structured outputs don't support length constraints.
 */
export const LIMITS = {
  findings: 6,
  evidencePerItem: 3,
  repPerformance: 4,
  nextSteps: 6,
  questions: 5,
  segments: 8,
  keyMoments: 6,
  risks: 5,
  questions_asked: 8,
  stakeholders: 8,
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

// ---------------------------------------------------------------------------
// Agents (v2)

const SpeakerRoleSchema = z.object({
  label: text("Speaker label exactly as written in the transcript."),
  role: z
    .enum(["rep", "customer", "other"])
    .describe("'rep' = the seller's side, 'customer' = the prospect's side, 'other' = anyone else or unclear."),
});

export const CustomerQuestionSchema = z.object({
  question: text("The customer's question, briefly, in plain words."),
  status: z
    .enum(["answered", "partially_answered", "unanswered"])
    .describe("Whether the seller answered it during the call."),
  answer_summary: text("How the seller answered, or what is still owed to the customer."),
  evidence: z.array(EvidenceSchema),
});

/** Agent 1, deal analyst: what the customer said and what to do next. */
export const DealAgentSchema = ModelOutputSchema.omit({ missed_opportunities: true, rep_performance: true }).extend({
  speakers: z.array(SpeakerRoleSchema).describe("Every distinct speaker label in the transcript, with their side."),
  customer_questions: z
    .array(CustomerQuestionSchema)
    .describe("Questions the customer asked, in order, with a verbatim quote of each from the customer's turn."),
});
export type DealAgentOutput = z.infer<typeof DealAgentSchema>;

const DimensionSchema = z.object({
  score: z.number().int().min(0).max(10).describe("0–10 against the rubric in the instructions."),
  rationale: text("One sentence: why this score, pointing to what happened in the call."),
  evidence: z.array(EvidenceSchema),
});

export const CALL_DIMENSIONS = ["discovery", "active_listening", "value_communication", "objection_handling", "next_steps"] as const;
export type CallDimension = (typeof CALL_DIMENSIONS)[number];

/** Agent 2, coach: how well the seller ran the conversation. */
export const CoachAgentSchema = z.object({
  dimensions: z.object(Object.fromEntries(CALL_DIMENSIONS.map((d) => [d, DimensionSchema])) as Record<CallDimension, typeof DimensionSchema>),
  coaching_summary: text("1–2 sentences: the single most useful thing for the seller to know about this call."),
  rep_performance: ModelOutputSchema.shape.rep_performance,
  missed_opportunities: ModelOutputSchema.shape.missed_opportunities,
  questions_to_ask: z
    .array(
      z.object({
        question: text("A question for the next conversation, phrased as the seller would ask it."),
        why: text("What it uncovers, tied to a gap in this conversation."),
      })
    )
    .describe("Questions for the next call that close the biggest gaps left open in this one."),
});
export type CoachAgentOutput = z.infer<typeof CoachAgentSchema>;

const QualificationItemSchema = z.object({
  status: z
    .enum(["confirmed", "partial", "unknown"])
    .describe("'confirmed' = stated clearly by the customer, 'partial' = hinted or incomplete, 'unknown' = not covered."),
  summary: text("What is known, in one sentence. For 'unknown', say what is missing."),
  evidence: z.array(EvidenceSchema),
  next_question: text("One question that would confirm or uncover it next time."),
});

export const QUALIFICATION_KEYS = ["budget", "authority", "need", "timeline"] as const;
export type QualificationKey = (typeof QUALIFICATION_KEYS)[number];

export const StakeholderSchema = z.object({
  name: text("Name as mentioned, or a role if no name was given (e.g. 'Their CFO')."),
  title: text("Job title or role if stated; empty if unknown."),
  side: z.enum(["customer", "seller", "other"]),
  buying_role: z
    .enum(["decision_maker", "champion", "influencer", "evaluator", "blocker", "end_user", "unknown"])
    .describe("Their role in the buying decision, as far as the conversation shows."),
  stance: z.enum(["supportive", "neutral", "skeptical", "unknown"]).describe("Their attitude toward this purchase."),
  present: z.boolean().describe("True if they spoke in this conversation, false if only mentioned."),
  evidence: z.array(EvidenceSchema),
});

/** Agent 3, deal dynamics: how the conversation went, and how qualified and risky the deal is. */
export const DynamicsAgentSchema = z.object({
  stakeholders: z
    .array(StakeholderSchema)
    .describe("People involved in or mentioned as part of the decision, customer side first."),
  sentiment: z.object({
    overall: z.enum(["positive", "neutral", "negative", "mixed"]).describe("The customer's overall tone across the call."),
    outcome: z
      .enum(["positive", "neutral", "negative"])
      .describe("Did the conversation move the deal forward (positive), leave it where it was (neutral) or set it back (negative)?"),
    outcome_rationale: text("One or two sentences explaining the outcome, referring to the conversation."),
    segments: z
      .array(
        z.object({
          start_turn: text('First turn ID of the segment, e.g. "T1".'),
          end_turn: text('Last turn ID of the segment, e.g. "T6".'),
          label: text('Short phase name, e.g. "Introductions", "Pricing discussion" (max 3 words).'),
          score: z.number().int().min(-100).max(100).describe("The customer's sentiment in this segment, -100 (very negative) to 100 (very positive)."),
          note: text("What drove the sentiment in this segment, in one short sentence."),
        })
      )
      .describe("3–8 consecutive segments that cover the whole conversation in order."),
  }),
  key_moments: z
    .array(
      z.object({
        type: z.enum(["positive", "negative"]).describe("Whether the moment helped or hurt the deal."),
        title: text("What happened, in under 10 words."),
        evidence: z.array(EvidenceSchema),
      })
    )
    .describe("Turning points: where interest rose or fell noticeably."),
  qualification: z.object(
    Object.fromEntries(QUALIFICATION_KEYS.map((k) => [k, QualificationItemSchema])) as Record<QualificationKey, typeof QualificationItemSchema>
  ),
  risks: z.array(
    z.object({
      title: text("The risk to the deal, in under 10 words."),
      severity: z.enum(["high", "medium", "low"]),
      explanation: text("Why it is a risk, grounded in the conversation."),
      mitigation: text("A concrete action that reduces it."),
      evidence: z.array(EvidenceSchema),
    })
  ),
});
export type DynamicsAgentOutput = z.infer<typeof DynamicsAgentSchema>;

/** Deterministic conversation metrics, computed in code from the turns (see metrics.ts). */
export const ConversationMetricsSchema = z.object({
  total_turns: z.number().int(),
  total_words: z.number().int(),
  /** Rough duration at 150 spoken words per minute. */
  estimated_minutes: z.number().int(),
  speakers: z.array(
    z.object({
      label: z.string(),
      role: z.enum(["rep", "customer", "other"]),
      words: z.number().int(),
      turns: z.number().int(),
      questions: z.number().int(),
      longest_turn_words: z.number().int(),
    })
  ),
  /** Share of words by side, 0–100; null without speaker labels. */
  talk_share: z.object({ rep: z.number(), customer: z.number(), other: z.number() }).nullable(),
  /** Word counts by side across up to 10 equal slices of the conversation; null without speaker labels. */
  talk_timeline: z.array(z.object({ rep: z.number().int(), customer: z.number().int(), other: z.number().int() })).nullable(),
});
export type ConversationMetrics = z.infer<typeof ConversationMetricsSchema>;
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
  /** v2+: which agents produced output. A failed optional agent leaves its sections unavailable. */
  agents: z
    .object({
      deal: z.literal("ok"),
      coach: z.enum(["ok", "failed"]),
      dynamics: z.enum(["ok", "failed"]),
    })
    .optional(),
});

export type VerificationMeta = z.infer<typeof VerificationMetaSchema>;

/** What's stored in `analyses.result`. */
export const AnalysisResultSchema = ModelOutputSchema.extend({
  interest: ModelOutputSchema.shape.interest.extend({ level: z.enum(["low", "medium", "high"]) }),
  meta: VerificationMetaSchema,
  // v2 additions: optional, so v1 results still parse.
  speakers: z.array(SpeakerRoleSchema).optional(),
  call_score: z
    .object({
      /** 0–100, derived in code from the dimension scores (mean × 10). */
      score: z.number().int(),
      dimensions: CoachAgentSchema.shape.dimensions,
      coaching_summary: z.string(),
    })
    .optional(),
  questions_to_ask: CoachAgentSchema.shape.questions_to_ask.optional(),
  // v3 additions.
  customer_questions: z.array(CustomerQuestionSchema).optional(),
  stakeholders: z.array(StakeholderSchema).optional(),
  sentiment: DynamicsAgentSchema.shape.sentiment.optional(),
  key_moments: DynamicsAgentSchema.shape.key_moments.optional(),
  qualification: DynamicsAgentSchema.shape.qualification.optional(),
  risks: DynamicsAgentSchema.shape.risks.optional(),
  metrics: ConversationMetricsSchema.optional(),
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

const capEvidence = <T extends { evidence: Evidence[] }>(x: T): T => ({ ...x, evidence: x.evidence.slice(0, LIMITS.evidencePerItem) });

export function capDealOutput(o: DealAgentOutput): DealAgentOutput {
  const capped = capModelOutput({ ...o, missed_opportunities: [], rep_performance: { strengths: [], improvements: [] } });
  return {
    summary: capped.summary,
    customer_needs: capped.customer_needs,
    pain_points: capped.pain_points,
    buying_signals: capped.buying_signals,
    objections: capped.objections,
    competitor_mentions: capped.competitor_mentions,
    interest: capped.interest,
    next_steps: capped.next_steps,
    follow_up_email: capped.follow_up_email,
    data_quality: capped.data_quality,
    speakers: o.speakers.slice(0, 12),
    customer_questions: o.customer_questions.slice(0, LIMITS.questions_asked).map(capEvidence),
  };
}

export function capCoachOutput(o: CoachAgentOutput): CoachAgentOutput {
  const list = <T extends { evidence: Evidence[] }>(xs: T[], n: number) => xs.slice(0, n).map(capEvidence);
  return {
    ...o,
    dimensions: Object.fromEntries(
      CALL_DIMENSIONS.map((d) => [d, capEvidence(o.dimensions[d])])
    ) as CoachAgentOutput["dimensions"],
    rep_performance: {
      strengths: list(o.rep_performance.strengths, LIMITS.repPerformance),
      improvements: list(o.rep_performance.improvements, LIMITS.repPerformance),
    },
    missed_opportunities: list(o.missed_opportunities, LIMITS.findings),
    questions_to_ask: o.questions_to_ask.slice(0, LIMITS.questions),
  };
}

export function capDynamicsOutput(o: DynamicsAgentOutput): DynamicsAgentOutput {
  return {
    ...o,
    sentiment: { ...o.sentiment, segments: o.sentiment.segments.slice(0, LIMITS.segments) },
    key_moments: o.key_moments.slice(0, LIMITS.keyMoments).map(capEvidence),
    qualification: Object.fromEntries(
      QUALIFICATION_KEYS.map((k) => [k, capEvidence(o.qualification[k])])
    ) as DynamicsAgentOutput["qualification"],
    risks: o.risks.slice(0, LIMITS.risks).map(capEvidence),
    stakeholders: o.stakeholders.slice(0, LIMITS.stakeholders).map(capEvidence),
  };
}

/** Call score 0–100: the mean of the five 0–10 dimension scores, × 10. Computed in code. */
export function deriveCallScore(dimensions: CoachAgentOutput["dimensions"]): number {
  const scores = CALL_DIMENSIONS.map((d) => Math.min(10, Math.max(0, dimensions[d].score)));
  return Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10);
}

/** Interest level is derived from the score in code, never taken from the model. */
export function withDerivedLevel(interest: ModelOutput["interest"]): AnalysisResult["interest"] {
  return { ...interest, level: interestLevel(interest.score) };
}
