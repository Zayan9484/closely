import type { Metadata } from "next";
import { Suspense } from "react";
import { CreditCard, Info } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { UsageBar } from "@/components/app/usage-meter";
import { PlanCards } from "@/components/shared/plan-cards";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { getPlan } from "@/lib/plans";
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

      <Suspense fallback={<Skeleton className="h-32 rounded-card" />}>
        <CurrentPlan />
      </Suspense>

      <section aria-labelledby="plans-heading" className="space-y-4">
        <div>
          <h2 id="plans-heading" className="text-heading text-foreground">
            All plans
          </h2>
          <p className="mt-1 text-meta text-muted-foreground">Prices in USD, billed monthly.</p>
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
    <section className="relative grid gap-6 overflow-hidden rounded-card border bg-card p-6 shadow-card sm:grid-cols-[1fr_18rem] sm:items-center">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-brand-subtle via-card to-card" aria-hidden="true" />
      <div className="relative flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-card bg-primary text-primary-foreground shadow-button" aria-hidden="true">
          <CreditCard className="size-6" />
        </span>
        <div>
          <p className="text-eyebrow text-muted-foreground">Current plan</p>
          <p className="mt-1 text-title-sm text-foreground">
            {plan.name} <span className="text-body font-normal text-muted-foreground">· ${plan.priceMonthly}/month</span>
          </p>
          <p className="mt-1 text-body text-muted-foreground">
            {plan.analysesPerMonth} analyses per month. Unused analyses don&apos;t roll over.
          </p>
        </div>
      </div>
      <div className="relative rounded-card border bg-background p-4">
        <p className="flex items-baseline justify-between text-label text-foreground tabular">
          <span>
            {usage.used} of {usage.limit} used
          </span>
          <span className="text-caption text-muted-foreground">Resets {formatShortDate(usage.resetsAt)}</span>
        </p>
        <UsageBar used={usage.used} limit={usage.limit} className="mt-3" />
      </div>
    </section>
  );
}

async function PlanCardsForUser() {
  const usage = await getUsage();
  return <PlanCards currentPlanId={usage.planId} />;
}
