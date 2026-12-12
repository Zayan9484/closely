import type { Turn } from "@/lib/ai/preprocess";
import { UNKNOWN_SPEAKER } from "@/lib/ai/preprocess";
import type { ConversationMetrics } from "@/lib/ai/schema";

/**
 * Conversation metrics computed in code from the turns (pure, deterministic,
 * unit-tested). Nothing here comes from the model except the side each
 * speaker is on (rep / customer / other), which the deal analyst returns.
 */

export type SpeakerRole = "rep" | "customer" | "other";

const WORDS_PER_MINUTE = 150;
const TIMELINE_SLICES = 10;

const normLabel = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

export function countWords(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

/** Counts questions as "?" marks, collapsing runs like "??". */
export function countQuestions(text: string): number {
  return (text.match(/\?+/g) ?? []).length;
}

/** Maps each speaker label to a side. Labels the model didn't classify are "other". */
export function roleLookup(speakers: { label: string; role: SpeakerRole }[]): (label: string) => SpeakerRole {
  const map = new Map(speakers.map((s) => [normLabel(s.label), s.role]));
  return (label) => map.get(normLabel(label)) ?? "other";
}

export function computeMetrics(
  turns: Turn[],
  speakers: { label: string; role: SpeakerRole }[],
  speakerLabelsDetected: boolean
): ConversationMetrics {
  const roleOf = roleLookup(speakers);
  const bySpeaker = new Map<string, ConversationMetrics["speakers"][number]>();
  let totalWords = 0;

  for (const t of turns) {
    const words = countWords(t.text);
    totalWords += words;
    const s = bySpeaker.get(t.speaker) ?? {
      label: t.speaker,
      role: t.speaker === UNKNOWN_SPEAKER ? "other" : roleOf(t.speaker),
      words: 0,
      turns: 0,
      questions: 0,
      longest_turn_words: 0,
    };
    s.words += words;
    s.turns += 1;
    s.questions += countQuestions(t.text);
    s.longest_turn_words = Math.max(s.longest_turn_words, words);
    bySpeaker.set(t.speaker, s);
  }

  const speakerList = [...bySpeaker.values()].sort((a, b) => b.words - a.words);
  const known = speakerLabelsDetected && speakerList.some((s) => s.role !== "other");

  let talk_share: ConversationMetrics["talk_share"] = null;
  let talk_timeline: ConversationMetrics["talk_timeline"] = null;
  if (known && totalWords > 0) {
    const sum = (role: SpeakerRole) => speakerList.filter((s) => s.role === role).reduce((n, s) => n + s.words, 0);
    const pct = (n: number) => Math.round((n / totalWords) * 1000) / 10;
    talk_share = { rep: pct(sum("rep")), customer: pct(sum("customer")), other: pct(sum("other")) };

    const slices = Math.min(TIMELINE_SLICES, turns.length);
    talk_timeline = Array.from({ length: slices }, () => ({ rep: 0, customer: 0, other: 0 }));
    turns.forEach((t, i) => {
      const slice = Math.min(slices - 1, Math.floor((i / turns.length) * slices));
      const role = t.speaker === UNKNOWN_SPEAKER ? "other" : roleOf(t.speaker);
      talk_timeline![slice][role] += countWords(t.text);
    });
  }

  return {
    total_turns: turns.length,
    total_words: totalWords,
    estimated_minutes: Math.max(1, Math.round(totalWords / WORDS_PER_MINUTE)),
    speakers: speakerList,
    talk_share,
    talk_timeline,
  };
}
