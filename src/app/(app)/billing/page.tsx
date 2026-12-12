import type { Metadata } from "next";
import { Suspense } from "react";
import { Info } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { UsageBar } from "@/components/app/usage-meter";
import { PlanCards } from "@/components/shared/plan-cards";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { getPlan } from "@/config/plans";
import { getUsage } from "@/lib/data";
import { formatShortDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Billing" };

export default function BillingPage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Billing" description="Your plan and monthly analysis allowance." />

      <Alert variant="info">
        <Info aria-hidden="true" />
        <AlertTitle>Paid plans are coming soon</AlertTitle>
        <AlertDescription>Payments aren&apos;t set up yet, so upgrades are turned off. Nothing here will charge you.</AlertDescription>
      </Alert>

      <Suspense fallback={<div className="h-32 animate-pulse rounded-xl border bg-card" aria-hidden="true" />}>
        <CurrentPlan />
      </Suspense>

      <section aria-labelledby="plans-heading" className="space-y-4">
        <div>
          <h2 id="plans-heading" className="text-section-title text-foreground">
            All plans
          </h2>
          <p className="mt-1 text-body text-muted-foreground">Prices in USD, billed monthly.</p>
        </div>
        <Suspense fallback={<PlanCards />}>
          <PlanCardsForUser />
        </Suspense>
      </section>
    </div>
  );
}

async function CurrentPlan() {
  const usage = await getUsage();
  const plan = getPlan(usage.planId);
  return (
    <section className="grid gap-5 rounded-xl border bg-card p-5 sm:grid-cols-[1fr_16rem] sm:items-center">
      <div>
        <p className="text-label text-muted-foreground">Current plan</p>
        <p className="mt-1 text-section-title text-foreground">
          {plan.name} <span className="text-body font-normal text-muted-foreground">· ${plan.priceMonthly}/month</span>
        </p>
        <p className="mt-1 text-body text-muted-foreground">
          {plan.analysesPerMonth} analyses per month. Unused analyses don&apos;t roll over.
        </p>
      </div>
      <div>
        <p className="text-label text-foreground tabular">
          {usage.used} of {usage.limit} analyses used
        </p>
        <UsageBar used={usage.used} limit={usage.limit} className="mt-2" />
        <p className="mt-1.5 text-meta text-muted-foreground">Resets {formatShortDate(usage.resetsAt)}</p>
      </div>
    </section>
  );
}

async function PlanCardsForUser() {
  const usage = await getUsage();
  return <PlanCards currentPlanId={usage.planId} />;
}
