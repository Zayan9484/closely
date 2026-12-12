import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { costPerAnalysis, plans, type PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";

type PlanCardsProps = {
  /** Marks the user's current plan. */
  currentPlanId?: PlanId;
  className?: string;
};

/**
 * Plan comparison. Billing isn't connected, so paid plans always show a
 * disabled "Available soon" button: nothing here implies a working checkout.
 */
export function PlanCards({ currentPlanId, className }: PlanCardsProps) {
  return (
    <div className={cn("grid gap-px overflow-hidden rounded-card border bg-border sm:grid-cols-2 xl:grid-cols-4", className)}>
      {plans.map((plan) => {
        const isCurrent = plan.id === currentPlanId;
        const isPaid = plan.priceMonthly > 0;

        return (
          <div
            key={plan.id}
            className="flex flex-col bg-card p-6"
          >
            <div className="flex min-h-5.5 items-center justify-between gap-2">
              <h3 className="text-subheading text-foreground">{plan.name}</h3>
              {isCurrent ? (
                <Badge variant="brand">Current plan</Badge>
              ) : (
                plan.highlighted && <Badge variant="neutral">Most popular</Badge>
              )}
            </div>
            <p className="mt-2 min-h-11 text-meta text-muted-foreground">{plan.description}</p>
            <p className="mt-5 flex items-baseline gap-1">
              <span className="text-metric text-foreground tabular">${plan.priceMonthly}</span>
              <span className="text-meta text-muted-foreground">/ month</span>
            </p>
            <p className="mt-1 text-meta text-muted-foreground tabular">
              {isPaid ? `$${costPerAnalysis(plan).toFixed(2)} per analysis` : "No card required"}
            </p>

            <div className="mt-5">
              {isCurrent ? (
                <Button className="w-full" variant="secondary" disabled>
                  Your current plan
                </Button>
              ) : isPaid ? (
                <Button className="w-full" variant="secondary" disabled>
                  Available soon
                </Button>
              ) : (
                <Button asChild className="w-full">
                  <Link href="/signup">Start free</Link>
                </Button>
              )}
            </div>

            <ul className="mt-6 space-y-2 text-body text-muted-foreground">
              {plan.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
