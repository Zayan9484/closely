import Link from "next/link";
import { Check } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { costPerAnalysis, plans, type PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";

type PlanCardsProps = {
  /** Marks the user's current plan. */
  currentPlanId?: PlanId;
  /**
   * The button for each plan, from the caller (checkout, plan change, links).
   * A paid plan without one shows a disabled "Available soon": that's the
   * fallback whenever billing isn't configured, so nothing implies a
   * checkout that doesn't work.
   */
  actions?: Partial<Record<PlanId, React.ReactNode>>;
  /** Shown under the current plan's button, e.g. "Cancels on Jan 3". */
  currentNote?: React.ReactNode;
  className?: string;
};

/** Plan comparison, shared by the landing page and /billing. */
export function PlanCards({ currentPlanId, actions, currentNote, className }: PlanCardsProps) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-4", className)}>
      {plans.map((plan) => {
        const isCurrent = plan.id === currentPlanId;
        const isPaid = plan.priceMonthly > 0;
        const featured = plan.highlighted && !currentPlanId;

        return (
          <div
            key={plan.id}
            className={cn(
              "relative flex flex-col rounded-card border bg-card p-6 shadow-card",
              featured && "border-brand shadow-card-hover ring-1 ring-brand",
              isCurrent && "border-brand ring-1 ring-brand"
            )}
          >
            {featured && (
              <span className="absolute -top-3 left-6 rounded-full bg-primary px-2.5 py-0.5 text-caption text-primary-foreground shadow-button">
                Most popular
              </span>
            )}
            <div className="flex min-h-5.5 items-center justify-between gap-2">
              <h3 className="text-card-title text-foreground">{plan.name}</h3>
              {isCurrent ? <Badge variant="brand">Current plan</Badge> : !featured && plan.highlighted && <Badge variant="neutral">Most popular</Badge>}
            </div>
            <p className="mt-2 min-h-11 text-meta text-muted-foreground">{plan.description}</p>
            <p className="mt-6 flex items-baseline gap-1">
              <span className="text-metric-xl text-foreground tabular">${plan.priceMonthly}</span>
              <span className="text-meta text-muted-foreground">/ month</span>
            </p>
            <p className="mt-2 text-meta text-muted-foreground tabular">
              {isPaid ? `$${costPerAnalysis(plan).toFixed(2)} per analysis` : "No card required"}
            </p>

            <div className="mt-6">
              {actions?.[plan.id] ? (
                actions[plan.id]
              ) : isCurrent ? (
                <Button className="w-full" size="lg" variant="secondary" disabled>
                  Your current plan
                </Button>
              ) : isPaid ? (
                <Button className="w-full" size="lg" variant="secondary" disabled>
                  Available soon
                </Button>
              ) : (
                <Button asChild size="lg" className="w-full">
                  <Link href="/signup">Start free</Link>
                </Button>
              )}
              {isCurrent && currentNote && <p className="mt-2 text-center text-caption text-muted-foreground">{currentNote}</p>}
            </div>

            <ul className="mt-6 space-y-2.5 border-t pt-6">
              {plan.features.map((feature) => (
                <li key={feature} className="flex gap-2.5 text-body text-foreground">
                  <Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
