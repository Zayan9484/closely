import Link from "next/link";
import { Zap } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getPlan, type PlanId } from "@/config/plans";

/**
 * Shown in place of the analysis form when a user has used all of their
 * monthly analyses. Credit checks are enforced server-side from Milestone 2.
 */
export function UpgradePrompt({ planId }: { planId: PlanId }) {
  const plan = getPlan(planId);
  return (
    <div className="relative overflow-hidden rounded-2xl border bg-card p-6 shadow-soft sm:p-8">
      <div
        aria-hidden="true"
        className="absolute -top-24 -right-24 size-64 rounded-full bg-brand/10 blur-3xl"
      />
      <span className="flex size-10 items-center justify-center rounded-xl bg-brand-subtle">
        <Zap className="size-5 text-brand" aria-hidden="true" />
      </span>
      <h2 className="mt-5 text-lg font-semibold">You&apos;ve used all {plan.analysesPerMonth} analyses this month</h2>
      <p className="mt-1.5 max-w-lg text-sm text-pretty text-muted-foreground">
        Upgrade to keep analysing conversations now, or wait until your allowance resets at the start of your next
        billing period. Your existing reports stay available either way.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button asChild size="lg">
          <Link href="/billing">Compare plans</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/analyses">View past analyses</Link>
        </Button>
      </div>
    </div>
  );
}
