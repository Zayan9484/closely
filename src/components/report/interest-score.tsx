import { InterestBadge } from "@/components/report/interest-badge";
import { clampScore } from "@/lib/interest";
import { cn } from "@/lib/utils";

/** "Customer interest  78/100  ● High" on one baseline. Pass `label={null}` to hide the label. */
export function InterestMetric({
  score,
  label = "Customer interest",
  className,
}: {
  score: number;
  label?: string | null;
  className?: string;
}) {
  const s = clampScore(score);
  return (
    <div className={cn("flex items-baseline gap-2", className)}>
      {label && <span className="text-meta text-muted-foreground">{label}</span>}
      <span className="text-metric text-foreground">
        {s}
        <span className="text-meta text-muted-foreground">/100</span>
      </span>
      <InterestBadge score={s} />
    </div>
  );
}

/** 4px bar (2px radius): muted track, brand fill. */
export function InterestBar({ score, label = "Customer interest", className }: { score: number; label?: string; className?: string }) {
  const s = clampScore(score);
  return (
    <div
      className={cn("h-1 overflow-hidden rounded-xs bg-muted", className)}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={s}
    >
      <div className="h-full rounded-xs bg-brand" style={{ width: `${s}%` }} />
    </div>
  );
}

/** Stacked: label, number + level, bar. */
export function InterestScore({
  score,
  label = "Customer interest",
  className,
}: {
  score: number;
  label?: string;
  className?: string;
}) {
  return (
    <div className={cn("min-w-40", className)}>
      <p className="text-meta text-muted-foreground">{label}</p>
      <InterestMetric score={score} label={null} className="mt-1" />
      <InterestBar score={score} label={label} className="mt-2" />
    </div>
  );
}
