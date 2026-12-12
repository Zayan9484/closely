import type { Turn } from "@/lib/ai/preprocess";
import { UNKNOWN_SPEAKER } from "@/lib/ai/preprocess";
import { countWords, roleLookup } from "@/lib/ai/metrics";
import { QUALIFICATION_KEYS, type AnalysisResult } from "@/lib/ai/schema";

/**
 * Report insights derived in code from a stored result and its transcript
 * (pure, deterministic, unit-tested). Computed when a report is shown, so
 * every report gets the current formulas.
 */

const WORDS_PER_MINUTE = 150;

// ---------------------------------------------------------------------------
// Deal health: a transparent composite, never a model guess.

export type HealthFactor = { key: string; label: string; value: number; weight: number; detail: string };
export type DealHealth = { score: number; band: "healthy" | "attention" | "at_risk"; factors: HealthFactor[] };

export const HEALTH_WEIGHTS = { interest: 0.35, qualification: 0.25, outcome: 0.2, risk: 0.2 } as const;

export function healthBand(score: number): DealHealth["band"] {
  return score >= 70 ? "healthy" : score >= 45 ? "attention" : "at_risk";
}

/** Null for reports without qualification, sentiment and risks (analyzed before v2, or an agent failed). */
export function dealHealth(r: AnalysisResult): DealHealth | null {
  if (!r.qualification || !r.sentiment || !r.risks) return null;
  const q = r.qualification;
  const qualValue =
    QUALIFICATION_KEYS.reduce((n, k) => n + (q[k].status === "confirmed" ? 1 : q[k].status === "partial" ? 0.5 : 0), 0) / QUALIFICATION_KEYS.length;
  const confirmed = QUALIFICATION_KEYS.filter((k) => q[k].status === "confirmed").length;
  const outcomeValue = { positive: 1, neutral: 0.5, negative: 0 }[r.sentiment.outcome];
  const sev = { high: 0, medium: 0, low: 0 };
  for (const risk of r.risks) sev[risk.severity]++;
  const riskValue = 1 - Math.min(1, sev.high * 0.4 + sev.medium * 0.2 + sev.low * 0.05);

  const factors: HealthFactor[] = [
    { key: "interest", label: "Customer interest", value: r.interest.score / 100, weight: HEALTH_WEIGHTS.interest, detail: `${r.interest.score}/100` },
    { key: "qualification", label: "Qualification", value: qualValue, weight: HEALTH_WEIGHTS.qualification, detail: `${confirmed} of 4 BANT confirmed` },
    { key: "outcome", label: "Call outcome", value: outcomeValue, weight: HEALTH_WEIGHTS.outcome, detail: r.sentiment.outcome[0].toUpperCase() + r.sentiment.outcome.slice(1) },
    {
      key: "risk",
      label: "Deal risks",
      value: riskValue,
      weight: HEALTH_WEIGHTS.risk,
      detail: r.risks.length ? `${sev.high} high, ${sev.medium} medium, ${sev.low} low` : "None found",
    },
  ];
  const score = Math.round(factors.reduce((n, f) => n + f.value * f.weight, 0) * 100);
  return { score, band: healthBand(score), factors };
}

// ---------------------------------------------------------------------------
// Conversation stats (Gong/Avoma-style coaching metrics) from the turns.

export type ConversationStats = {
  /** Speaker changes per minute of estimated talk. */
  interactivity: number;
  /** Longest single rep turn, in estimated seconds. */
  longestRepMonologueSec: number;
  /** Longest single customer turn, in estimated seconds. */
  longestCustomerStorySec: number;
  repQuestions: number;
  customerQuestions: number;
  minutes: number;
};

const secs = (words: number) => Math.round((words / WORDS_PER_MINUTE) * 60);

export function conversationStats(turns: Turn[], speakers: AnalysisResult["speakers"]): ConversationStats | null {
  if (!speakers?.length || turns.length < 2) return null;
  const roleOf = roleLookup(speakers);
  let switches = 0;
  let words = 0;
  let longestRep = 0;
  let longestCustomer = 0;
  let repQ = 0;
  let custQ = 0;
  turns.forEach((t, i) => {
    const w = countWords(t.text);
    words += w;
    if (i > 0 && t.speaker !== turns[i - 1].speaker) switches++;
    const role = t.speaker === UNKNOWN_SPEAKER ? "other" : roleOf(t.speaker);
    const q = (t.text.match(/\?+/g) ?? []).length;
    if (role === "rep") {
      longestRep = Math.max(longestRep, w);
      repQ += q;
    } else if (role === "customer") {
      longestCustomer = Math.max(longestCustomer, w);
      custQ += q;
    }
  });
  const minutes = Math.max(words / WORDS_PER_MINUTE, 0.5);
  return {
    interactivity: Math.round((switches / minutes) * 10) / 10,
    longestRepMonologueSec: secs(longestRep),
    longestCustomerStorySec: secs(longestCustomer),
    repQuestions: repQ,
    customerQuestions: custQ,
    minutes: Math.max(1, Math.round(minutes)),
  };
}

/** Recommended rep share of talk time (Avoma recommends 35–45%; Gong reports ~43% for top performers). */
export const REP_TALK_RANGE = { min: 35, max: 45 } as const;

export function talkVerdict(repShare: number): { status: "low" | "ok" | "high"; label: string } {
  if (repShare > REP_TALK_RANGE.max) return { status: "high", label: "The rep talked more than recommended" };
  if (repShare < REP_TALK_RANGE.min) return { status: "low", label: "The rep talked less than recommended" };
  return { status: "ok", label: "Within the recommended range" };
}

// ---------------------------------------------------------------------------
// Time by topic, from the sentiment phases.

export type TopicShare = { label: string; share: number; words: number };

export function topicShares(segments: NonNullable<AnalysisResult["sentiment"]>["segments"], turns: Turn[]): TopicShare[] {
  const index = new Map(turns.map((t, i) => [t.id, i]));
  const totals = new Map<string, number>();
  let all = 0;
  for (const s of segments) {
    const a = index.get(s.start_turn);
    const b = index.get(s.end_turn);
    if (a === undefined || b === undefined) continue;
    let w = 0;
    for (let i = a; i <= b; i++) w += countWords(turns[i].text);
    totals.set(s.label, (totals.get(s.label) ?? 0) + w);
    all += w;
  }
  if (!all) return [];
  return [...totals.entries()]
    .map(([label, words]) => ({ label, words, share: Math.round((words / all) * 1000) / 10 }))
    .sort((x, y) => y.words - x.words);
}

/** Turn-level speaker segments for the call timeline: start offset and width as fractions of all words. */
export type TimelineTurn = { id: string; speaker: string; role: "rep" | "customer" | "other"; start: number; width: number };

export function speakerTimeline(turns: Turn[], speakers: AnalysisResult["speakers"]): TimelineTurn[] {
  const roleOf = roleLookup(speakers ?? []);
  const words = turns.map((t) => Math.max(1, countWords(t.text)));
  const total = words.reduce((a, b) => a + b, 0);
  let offset = 0;
  return turns.map((t, i) => {
    const seg = {
      id: t.id,
      speaker: t.speaker,
      role: t.speaker === UNKNOWN_SPEAKER ? ("other" as const) : roleOf(t.speaker),
      start: offset / total,
      width: words[i] / total,
    };
    offset += words[i];
    return seg;
  });
}
