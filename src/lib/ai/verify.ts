import { domainPlaybooks } from "@/config/domains";
import type { Turn } from "@/lib/ai/preprocess";
import {
  CALL_DIMENSIONS,
  deriveCallScore,
  PROMPT_VERSION,
  QUALIFICATION_KEYS,
  QUOTE_MAX_CHARS,
  withDerivedLevel,
  type AnalysisResult,
  type CoachAgentOutput,
  type ConversationMetrics,
  type DealAgentOutput,
  type DomainAgentOutput,
  type DynamicsAgentOutput,
  type Evidence,
  type ModelOutput,
  type VerificationMeta,
} from "@/lib/ai/schema";

/**
 * Deterministic evidence verification (pure, unit-tested).
 *
 * The model is asked to quote verbatim, but nothing it returns is trusted:
 * 1. Each quote is normalized and must be a substring of the turn it cites.
 * 2. If not, the whole transcript is searched and `turn_id` corrected.
 * 3. If it's still not found (or too short to mean anything), it's dropped.
 * 4. A "stated" finding left without a verified quote becomes "inferred"
 *    with low confidence. A competitor mention without one is dropped.
 * v2 agents get the same treatment: a key moment without a verified quote is
 * dropped, a "confirmed" qualification item without one becomes "partial",
 * and sentiment segments must cite real turns, in order. Customer questions
 * and stakeholders must be backed by a verified quote, or they are dropped.
 */

/** Quotes shorter than this (normalized) are too generic to count as evidence. */
export const MIN_QUOTE_CHARS = 6;

const cp = (...codes: number[]) => codes.map((c) => String.fromCharCode(c)).join("");
const SINGLE_QUOTES = new RegExp(`[${cp(0x2018, 0x2019, 0x201a, 0x201b, 0x2032)}]`, "g");
const DOUBLE_QUOTES = new RegExp(`[${cp(0x201c, 0x201d, 0x201e, 0x201f, 0x2033)}]`, "g");
const DASHES = new RegExp(`[${cp(0x2010, 0x2011, 0x2012, 0x2013, 0x2014, 0x2015, 0x2212)}]`, "g");
const ELLIPSIS = new RegExp(cp(0x2026), "g");
// Quote marks, punctuation and whitespace that may wrap a quote.
const EDGE = `\\s"'\`.,;:!?()\\[\\]{}-`;
const EDGES = new RegExp(`^[${EDGE}]+|[${EDGE}]+$`, "g");

/** Lowercase, unify quotes/dashes/ellipses, collapse whitespace. */
export function normalizeForMatch(s: string): string {
  return s
    .normalize("NFKC")
    .replace(SINGLE_QUOTES, "'")
    .replace(DOUBLE_QUOTES, '"')
    .replace(DASHES, "-")
    .replace(ELLIPSIS, "...")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** normalizeForMatch + strip surrounding quote marks and punctuation. */
export function normalizeQuote(s: string): string {
  return normalizeForMatch(s).replace(EDGES, "");
}

/** Strip wrapping quote marks/whitespace for display; keep the words verbatim. */
function cleanQuote(s: string): string {
  let q = s.trim().replace(new RegExp(`^[\\s"'${cp(0x201c, 0x201d, 0x2018, 0x2019)}]+|[\\s"'${cp(0x201c, 0x201d, 0x2018, 0x2019)}]+$`, "g"), "");
  if (q.length > QUOTE_MAX_CHARS) {
    // A prefix of a verbatim quote is still verbatim.
    const cut = q.slice(0, QUOTE_MAX_CHARS);
    const lastSpace = cut.lastIndexOf(" ");
    q = lastSpace > QUOTE_MAX_CHARS * 0.6 ? cut.slice(0, lastSpace) : cut;
  }
  return q;
}

type Counters = Omit<VerificationMeta, "prompt_version" | "model" | "agents">;

export function createVerifier(turns: Turn[]) {
  const normalizedTurns = turns.map((t) => ({ turn: t, text: normalizeForMatch(t.text) }));
  const byId = new Map(normalizedTurns.map((t) => [t.turn.id.toUpperCase(), t]));
  const counters: Counters = {
    quotes_total: 0,
    quotes_verified: 0,
    quotes_relocated: 0,
    findings_downgraded: 0,
    competitors_dropped: 0,
  };

  /** Returns only the evidence that verifies, with corrected turn IDs and speakers. */
  function verifyEvidence(items: Evidence[]): Evidence[] {
    const kept: Evidence[] = [];
    const seen = new Set<string>();
    for (const item of items) {
      counters.quotes_total++;
      const quote = cleanQuote(item.quote ?? "");
      const needle = normalizeQuote(quote);
      if (needle.length < MIN_QUOTE_CHARS) continue;

      const cited = byId.get(String(item.turn_id ?? "").trim().toUpperCase());
      let match = cited && cited.text.includes(needle) ? cited : undefined;
      if (!match) {
        match = normalizedTurns.find((t) => t.text.includes(needle));
        if (match) counters.quotes_relocated++;
      }
      if (!match) continue;

      const key = `${match.turn.id}|${needle}`;
      if (seen.has(key)) continue; // same quote cited twice in one finding
      seen.add(key);

      counters.quotes_verified++;
      kept.push({ turn_id: match.turn.id, speaker: match.turn.speaker, quote });
    }
    return kept;
  }

  function verifyFinding<F extends { basis: "stated" | "inferred"; confidence: "high" | "medium" | "low"; evidence: Evidence[] }>(
    finding: F
  ): F {
    const evidence = verifyEvidence(finding.evidence ?? []);
    if (finding.basis === "stated" && evidence.length === 0) {
      counters.findings_downgraded++;
      return { ...finding, evidence, basis: "inferred", confidence: "low" };
    }
    return { ...finding, evidence };
  }

  return { verifyEvidence, verifyFinding, counters };
}

/** Outputs of the optional v2 agents, plus code-computed metrics. */
export type AgentExtras = {
  speakers?: DealAgentOutput["speakers"];
  customer_questions?: DealAgentOutput["customer_questions"];
  coach?: CoachAgentOutput | null;
  dynamics?: DynamicsAgentOutput | null;
  domain?: DomainAgentOutput | null;
  metrics?: ConversationMetrics;
};

/** Keeps segments whose turn IDs exist, ordered by position, with start ≤ end. */
export function cleanSegments(
  segments: DynamicsAgentOutput["sentiment"]["segments"],
  turns: Turn[]
): DynamicsAgentOutput["sentiment"]["segments"] {
  const index = new Map(turns.map((t, i) => [t.id.toUpperCase(), i]));
  return segments
    .map((s) => ({ s, a: index.get(s.start_turn.trim().toUpperCase()), b: index.get(s.end_turn.trim().toUpperCase()) }))
    .filter((x): x is { s: (typeof segments)[number]; a: number; b: number } => x.a !== undefined && x.b !== undefined)
    .map(({ s, a, b }) => ({
      ...s,
      start_turn: turns[Math.min(a, b)].id,
      end_turn: turns[Math.max(a, b)].id,
      score: Math.max(-100, Math.min(100, Math.round(s.score))),
      position: Math.min(a, b),
    }))
    .sort((x, y) => x.position - y.position)
    .map((x) => ({ start_turn: x.start_turn, end_turn: x.end_turn, label: x.label, score: x.score, note: x.note }));
}

export function verifyAnalysis(
  output: ModelOutput,
  turns: Turn[],
  { model, speakerLabelsDetected }: { model: string; speakerLabelsDetected: boolean },
  extras: AgentExtras = {}
): AnalysisResult {
  const v = createVerifier(turns);

  const competitor_mentions = output.competitor_mentions
    .map((c) => ({ ...c, evidence: v.verifyEvidence(c.evidence ?? []) }))
    .filter((c) => {
      if (c.evidence.length > 0) return true;
      v.counters.competitors_dropped++;
      return false;
    });

  return {
    summary: output.summary,
    customer_needs: output.customer_needs.map(v.verifyFinding),
    pain_points: output.pain_points.map(v.verifyFinding),
    buying_signals: output.buying_signals.map(v.verifyFinding),
    objections: output.objections.map(v.verifyFinding),
    missed_opportunities: output.missed_opportunities.map(v.verifyFinding),
    competitor_mentions,
    interest: withDerivedLevel({ ...output.interest, evidence: v.verifyEvidence(output.interest.evidence ?? []) }),
    rep_performance: {
      strengths: output.rep_performance.strengths.map(v.verifyFinding),
      improvements: output.rep_performance.improvements.map(v.verifyFinding),
    },
    next_steps: output.next_steps,
    follow_up_email: output.follow_up_email,
    data_quality: {
      ...output.data_quality,
      // A fact we know from preprocessing; don't take the model's word for it.
      speaker_labels_detected: speakerLabelsDetected,
    },
    ...verifyExtras(v, turns, extras),
    meta: {
      ...v.counters,
      prompt_version: PROMPT_VERSION,
      model,
      ...("coach" in extras || "dynamics" in extras
        ? {
            agents: {
              deal: "ok" as const,
              coach: extras.coach ? ("ok" as const) : ("failed" as const),
              dynamics: extras.dynamics ? ("ok" as const) : ("failed" as const),
              ...("domain" in extras ? { domain: extras.domain ? ("ok" as const) : ("failed" as const) } : {}),
            },
          }
        : {}),
    },
  };
}

function verifyExtras(
  v: ReturnType<typeof createVerifier>,
  turns: Turn[],
  { speakers, customer_questions, coach, dynamics, domain, metrics }: AgentExtras
): Partial<AnalysisResult> {
  const out: Partial<AnalysisResult> = {};
  if (speakers) out.speakers = speakers;
  if (customer_questions) {
    out.customer_questions = customer_questions
      .map((q) => ({ ...q, evidence: v.verifyEvidence(q.evidence ?? []) }))
      .filter((q) => q.evidence.length > 0);
  }
  if (metrics) out.metrics = metrics;

  if (coach) {
    const dimensions = Object.fromEntries(
      CALL_DIMENSIONS.map((d) => {
        const dim = coach.dimensions[d];
        return [d, { ...dim, score: Math.max(0, Math.min(10, Math.round(dim.score))), evidence: v.verifyEvidence(dim.evidence ?? []) }];
      })
    ) as CoachAgentOutput["dimensions"];
    out.call_score = { score: deriveCallScore(dimensions), dimensions, coaching_summary: coach.coaching_summary };
    out.questions_to_ask = coach.questions_to_ask;
  }

  if (dynamics) {
    out.sentiment = { ...dynamics.sentiment, segments: cleanSegments(dynamics.sentiment.segments, turns) };
    out.key_moments = dynamics.key_moments
      .map((m) => ({ ...m, evidence: v.verifyEvidence(m.evidence ?? []) }))
      .filter((m) => m.evidence.length > 0);
    out.qualification = Object.fromEntries(
      QUALIFICATION_KEYS.map((k) => {
        const item = dynamics.qualification[k];
        const evidence = v.verifyEvidence(item.evidence ?? []);
        const status = item.status === "confirmed" && evidence.length === 0 ? "partial" : item.status;
        return [k, { ...item, status, evidence }];
      })
    ) as DynamicsAgentOutput["qualification"];
    out.risks = dynamics.risks.map((r) => ({ ...r, evidence: v.verifyEvidence(r.evidence ?? []) }));
    out.stakeholders = (dynamics.stakeholders ?? [])
      .map((s) => ({ ...s, evidence: v.verifyEvidence(s.evidence ?? []) }))
      .filter((s) => s.evidence.length > 0);
  }
  if (domain) out.domain = cleanDomain(domain, v);
  return out;
}

/**
 * Keeps one coverage entry per topic of the chosen domain's playbook, in
 * playbook order: unknown topic ids are dropped, topics the model skipped
 * are added as "missing", quotes are verified, and "covered" without a
 * verified quote becomes "partial".
 */
function cleanDomain(d: DomainAgentOutput, v: ReturnType<typeof createVerifier>): DomainAgentOutput {
  const playbook = domainPlaybooks[d.domain];
  const byId = new Map(d.coverage.map((c) => [c.topic_id.trim(), c]));
  const coverage = playbook.topics.map((topic) => {
    const c = byId.get(topic.id);
    if (!c) return { topic_id: topic.id, status: "missing" as const, summary: "Not discussed.", evidence: [], suggested_question: "" };
    const evidence = v.verifyEvidence(c.evidence ?? []);
    const status = c.status === "covered" && evidence.length === 0 ? ("partial" as const) : c.status;
    return { ...c, topic_id: topic.id, status, evidence };
  });
  return { ...d, coverage };
}

/** Buying signals that survived verification (stored for dashboard totals). */
export function countBuyingSignals(result: AnalysisResult): number {
  return result.buying_signals.length;
}
