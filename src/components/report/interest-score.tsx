import { InterestBadge } from "@/components/report/interest-badge";
import { clampScore } from "@/lib/interest";
import { cn } from "@/lib/utils";

/** "Customer interest  78/100  High", laid out on one baseline. */
export function InterestMetric({
  score,
  label = "Customer interest",
  className,
}: {
  score: number;
  label?: string;
  className?: string;
}) {
  const s = clampScore(score);
  return (
    <div className={cn("flex items-baseline gap-2", className)}>
      <span className="text-label text-muted-foreground">{label}</span>
      <span className="text-metric text-foreground tabular">
        {s}
        <span className="text-body font-normal text-muted-foreground">/100</span>
      </span>
      <InterestBadge score={s} className="self-center" />
    </div>
  );
}

/** 4px rounded bar showing a 0–100 score. */
export function InterestBar({ score, label = "Customer interest", className }: { score: number; label?: string; className?: string }) {
  const s = clampScore(score);
  return (
    <div
      className={cn("h-1 overflow-hidden rounded-full bg-muted", className)}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={s}
    >
      <div className="h-full rounded-full bg-primary" style={{ width: `${s}%` }} />
    </div>
  );
}

/** Stacked score: label, number + badge, bar. Same bands as the dashboard. */
export function InterestScore({
  score,
  label = "Customer interest",
  className,
}: {
  score: number;
  label?: string;
  className?: string;
}) {
  const s = clampScore(score);
  return (
    <div className={cn("min-w-40", className)}>
      <p className="text-label text-muted-foreground">{label}</p>
      <div className="mt-1 flex items-center gap-2">
        <p className="text-metric text-foreground tabular">
          {s}
          <span className="text-body font-normal text-muted-foreground">/100</span>
        </p>
        <InterestBadge score={s} />
      </div>
      <InterestBar score={s} label={label} className="mt-2" />
    </div>
  );
}
