import { InterestBadge } from "@/components/report/interest-badge";
import { clampScore } from "@/lib/interest";
import { cn } from "@/lib/utils";

/** Score /100 + Low/Medium/High badge + thin bar. Same bands as the dashboard. */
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
        <p className="text-metric tabular">
          {s}
          <span className="text-body font-normal text-muted-foreground">/100</span>
        </p>
        <InterestBadge score={s} />
      </div>
      <div
        className="mt-2 h-1 overflow-hidden rounded-full bg-muted"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={s}
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${s}%` }} />
      </div>
    </div>
  );
}
