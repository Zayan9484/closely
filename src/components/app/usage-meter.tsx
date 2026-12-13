import type { UsageSummary } from "@/lib/data/types";
import { getPlan } from "@/lib/plans";
import { cn } from "@/lib/utils";

/** Usage bar: muted track, brand fill. */
export function UsageBar({
  used,
  limit,
  thin = false,
  className,
}: {
  used: number;
  limit: number;
  thin?: boolean;
  className?: string;
}) {
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
  return (
    <div
      className={cn("overflow-hidden rounded-full bg-muted", thin ? "h-1.5" : "h-2", className)}
      role="progressbar"
      aria-label="Analyses used this month"
      aria-valuemin={0}
      aria-valuemax={limit}
      aria-valuenow={used}
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-brand to-brand-text transition-[width] duration-300 ease-out"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** At or above this share of the allowance, free users see an "Upgrade" nudge. */
export const UPGRADE_NUDGE_AT = 0.8;

/** True when the sidebar should nudge: free plan, at least 80% used, and billing can take payments. */
export function shouldNudgeUpgrade(usage: UsageSummary, billingAvailable: boolean): boolean {
  return billingAvailable && usage.planId === "free" && usage.limit > 0 && usage.used / usage.limit >= UPGRADE_NUDGE_AT;
}

/**
 * Usage on the sidebar's Billing item: "1/3", or an "Upgrade" pill when the
 * free allowance is nearly used (see shouldNudgeUpgrade). The whole item
 * links to /billing.
 */
export function UsageNavBadge({ usage, showUpgrade = false }: { usage: UsageSummary; showUpgrade?: boolean }) {
  const plan = getPlan(usage.planId);
  const label = `${plan.name} plan: ${usage.used} of ${usage.limit} analyses used this month`;
  if (showUpgrade) {
    return (
      <span className="rounded-full bg-primary px-2 py-0.5 text-caption text-primary-foreground" title={label}>
        Upgrade
        <span className="sr-only">. {label}</span>
      </span>
    );
  }
  return (
    <span className="rounded-full bg-muted px-1.5 py-0.5 text-caption text-muted-foreground tabular" title={label}>
      <span aria-hidden="true">
        {usage.used}/{usage.limit}
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
