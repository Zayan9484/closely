import Link from "next/link";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { costPerAnalysis, plans, type PlanId } from "@/config/plans";
import { cn } from "@/lib/utils";

type PlanCardsProps = {
  /** Highlights the user's current plan and changes the CTA copy. */
  currentPlanId?: PlanId;
  /** Build the CTA target for each plan. */
  ctaHref?: (planId: PlanId) => string;
  /** Disable paid-plan CTAs (e.g. when payments are not configured). */
  paidDisabled?: boolean;
  className?: string;
};

export function PlanCards({
  currentPlanId,
  ctaHref = (id) => (id === "free" ? "/signup" : `/signup?plan=${id}`),
  paidDisabled = false,
  className,
}: PlanCardsProps) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-4", className)}>
      {plans.map((plan) => {
        const isCurrent = plan.id === currentPlanId;
        const isPaid = plan.priceMonthly > 0;
        const perAnalysis = costPerAnalysis(plan);
        const disabled = isCurrent || (isPaid && paidDisabled);

        return (
          <div
            key={plan.id}
            className={cn(
              "relative flex flex-col rounded-2xl border bg-card p-6 shadow-soft transition-shadow hover:shadow-lifted",
              plan.highlighted && "border-foreground/20 ring-1 ring-foreground/10"
            )}
          >
            {plan.highlighted && (
              <span className="absolute -top-2.5 left-6 rounded-full bg-primary px-2.5 py-0.5 text-[0.6875rem] font-medium text-primary-foreground">
                Most popular
              </span>
            )}
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">{plan.name}</h3>
              {isCurrent && (
                <span className="rounded-full bg-brand-subtle px-2 py-0.5 text-[0.6875rem] font-medium text-brand">
                  Current plan
                </span>
              )}
            </div>
            <p className="mt-2 min-h-10 text-sm text-pretty text-muted-foreground">
              {plan.description}
            </p>
            <div className="mt-5 flex items-baseline gap-1">
              <span className="text-4xl font-semibold tracking-tight tabular">
                ${plan.priceMonthly}
              </span>
              <span className="text-sm text-muted-foreground">/ month</span>
            </div>
            <p className="mt-1 h-5 text-xs text-muted-foreground tabular">
              {isPaid ? `$${perAnalysis.toFixed(2)} per analysis` : "No card required"}
            </p>

            <div className="mt-5">
              {disabled ? (
                <Button className="w-full" size="lg" variant="outline" disabled>
                  {isCurrent ? "Your current plan" : "Available soon"}
                </Button>
              ) : (
                <Button
                  asChild
                  className="w-full"
                  size="lg"
                  variant={plan.highlighted ? "default" : "outline"}
                >
                  <Link href={ctaHref(plan.id)}>
                    {isPaid ? `Choose ${plan.name}` : "Start for free"}
                  </Link>
                </Button>
              )}
            </div>

            <ul className="mt-6 space-y-2.5 border-t pt-5 text-sm">
              {plan.features.map((feature) => (
                <li key={feature} className="flex gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                  <span className="text-foreground/85">{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
