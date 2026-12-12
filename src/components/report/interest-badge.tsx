import { DotLabel, type DotTone } from "@/components/ui/dot";
import { interestLabel, interestLevel } from "@/lib/interest";

const tone: Record<ReturnType<typeof interestLevel>, DotTone> = { low: "neutral", medium: "warning", high: "success" };

/** Low / Medium / High as text with a coloured dot, derived from a 0–100 score. */
export function InterestBadge({ score, className }: { score: number; className?: string }) {
  const level = interestLevel(score);
  return (
    <DotLabel tone={tone[level]} className={className ?? "text-muted-foreground"}>
      {interestLabel(level)}
    </DotLabel>
  );
}
