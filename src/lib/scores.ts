/** Call score (0–100) label bands, shared by the report, dashboard and landing preview. */
export function callScoreLabel(score: number): string {
  return score >= 80 ? "Excellent" : score >= 65 ? "Strong" : score >= 50 ? "Fair" : "Needs work";
}
