import Link from "next/link";
import { Check } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { costPerAnalysis, plans, type PlanId } from "@/config/plans";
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
    <div className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-4", className)}>
      {plans.map((plan) => {
        const isCurrent = plan.id === currentPlanId;
        const isPaid = plan.priceMonthly > 0;

        return (
          <div
            key={plan.id}
            className={cn("flex flex-col rounded-xl border bg-card p-5", plan.highlighted && "border-input")}
          >
            <div className="flex min-h-5.5 items-center justify-between gap-2">
              <h3 className="text-card-title text-foreground">{plan.name}</h3>
              {isCurrent ? (
                <Badge variant="brand">Current plan</Badge>
              ) : (
                plan.highlighted && <Badge variant="neutral">Most popular</Badge>
              )}
            </div>
            <p className="mt-2 min-h-11 text-body text-pretty text-muted-foreground">{plan.description}</p>
            <p className="mt-5 flex items-baseline gap-1">
              <span className="text-metric text-foreground tabular">${plan.priceMonthly}</span>
              <span className="text-meta text-muted-foreground">/ month</span>
            </p>
            <p className="mt-1 text-meta text-muted-foreground tabular">
              {isPaid ? `$${costPerAnalysis(plan).toFixed(2)} per analysis` : "No card required"}
            </p>

            <div className="mt-5">
              {isCurrent ? (
                <Button className="w-full" variant="outline" disabled>
                  Your current plan
                </Button>
              ) : isPaid ? (
                <Button className="w-full" variant="outline" disabled>
                  Available soon
                </Button>
              ) : (
                <Button asChild className="w-full">
                  <Link href="/signup">Start free</Link>
                </Button>
              )}
            </div>

            <ul className="mt-5 space-y-2 border-t pt-5 text-body">
              {plan.features.map((feature) => (
                <li key={feature} className="flex gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="text-foreground">{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
