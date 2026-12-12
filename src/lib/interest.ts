/**
 * Customer interest is scored 0–100 everywhere in CallProof.
 * The bands are shared by the UI and (Milestone 2) the analysis pipeline,
 * which derives `level` from `score` in code rather than trusting the model.
 */
export type InterestLevel = "low" | "medium" | "high";

export const INTEREST_BANDS = {
  low: { min: 0, max: 39, label: "Low" },
  medium: { min: 40, max: 69, label: "Medium" },
  high: { min: 70, max: 100, label: "High" },
} as const satisfies Record<InterestLevel, { min: number; max: number; label: string }>;

export function clampScore(score: number): number {
  return Math.min(100, Math.max(0, Math.round(score)));
}

export function interestLevel(score: number): InterestLevel {
  const s = clampScore(score);
  if (s >= INTEREST_BANDS.high.min) return "high";
  if (s >= INTEREST_BANDS.medium.min) return "medium";
  return "low";
}

export function interestLabel(level: InterestLevel): string {
  return INTEREST_BANDS[level].label;
}
