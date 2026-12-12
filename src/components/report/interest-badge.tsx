import { Badge } from "@/components/ui/badge";
import { interestLabel, interestLevel } from "@/lib/interest";

const variant = { low: "neutral", medium: "warning", high: "success" } as const;

/** Low / Medium / High badge derived from a 0–100 score. */
export function InterestBadge({ score, className }: { score: number; className?: string }) {
  const level = interestLevel(score);
  return (
    <Badge variant={variant[level]} className={className}>
      {interestLabel(level)}
    </Badge>
  );
}
