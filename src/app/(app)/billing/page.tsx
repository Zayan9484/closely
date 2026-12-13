import type { Metadata } from "next";
import { Suspense } from "react";
import { CreditCard, Info } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { UsageBar } from "@/components/app/usage-meter";
import { BillingCheckoutProvider, ChangePlanButton, CheckoutButton } from "@/components/billing/billing-checkout";
import { ManageBillingButton } from "@/components/billing/manage-billing-button";
import { TestModeBadge } from "@/components/billing/test-mode-badge";
import { PlanCards } from "@/components/shared/plan-cards";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PAID_PLAN_IDS } from "@/lib/billing/config";
import { isBillingConfigured, isBillingSandbox } from "@/lib/billing/server";
import { getBilling, getUsage } from "@/lib/data";
import type { BillingSummary } from "@/lib/data/types";
import { formatDate } from "@/lib/dates";
import { getPlan, type PlanId } from "@/lib/plans";

export const metadata: Metadata = { title: "Billing" };

const STATUS: Record<NonNullable<BillingSummary["subscription"]>["status"], { label: string; variant: "success" | "warning" | "neutral" }> = {
  active: { label: "Active", variant: "success" },
  trialing: { label: "Trial", variant: "success" },
  past_due: { label: "Payment past due", variant: "warning" },
  paused: { label: "Paused", variant: "neutral" },
  canceled: { label: "Canceled", variant: "neutral" },
};

export default function BillingPage() {
  const configured = isBillingConfigured();
  const sandbox = isBillingSandbox();

  return (
    <div className="space-y-8">
      <PageHeader
        title="Billing"
        description="Your plan, usage and payments."
        actions={sandbox ? <TestModeBadge className="self-start sm:self-end" /> : undefined}
      />

      {!configured && (
        <Alert variant="info">
          <Info aria-hidden="true" />
          <AlertTitle>Paid plans are coming soon</AlertTitle>
          <AlertDescription>Payments aren&apos;t set up yet, so upgrades are turned off. Nothing here will charge you.</AlertDescription>
        </Alert>
      )}

      {sandbox && (
        <Alert variant="warning">
          <Info aria-hidden="true" />
          <AlertTitle>Test mode</AlertTitle>
          <AlertDescription>
            Billing runs in Paddle&apos;s sandbox. Use Paddle&apos;s test cards; no real payment is taken.
          </AlertDescription>
        </Alert>
      )}

      <Suspense fallback={<Skeleton className="h-40 rounded-card" />}>
        <CurrentPlan />
      </Suspense>

      <section aria-labelledby="plans-heading" className="space-y-4">
        <div>
          <h2 id="plans-heading" className="flex items-center gap-2 text-heading text-foreground">
            All plans
            {sandbox && <TestModeBadge />}
          </h2>
          <p className="mt-1 text-meta text-muted-foreground">
            Prices in USD, billed monthly{configured ? " by Paddle, our reseller and merchant of record" : ""}.
          </p>
        </div>
        <Suspense fallback={<PlanCards />}>
          <PlanCardsForUser />
        </Suspense>
      </section>
    </div>
  );
}

function renewalLine(sub: NonNullable<BillingSummary["subscription"]>): string | null {
  const end = sub.currentPeriodEnd ? formatDate(sub.currentPeriodEnd) : null;
  switch (sub.status) {
    case "active":
    case "trialing":
      if (!end) return null;
      return sub.cancelAtPeriodEnd ? `Cancels on ${end}. You keep ${getPlan(sub.plan).name} until then.` : `Renews on ${end}.`;
    case "past_due":
      return "Your last payment didn't go through. Paddle will retry it; update your payment method in Manage billing to keep your plan.";
    case "paused":
      return "Your subscription is paused. You're on the Free allowance until it resumes.";
    case "canceled":
      return "Your subscription has ended. You're on the Free plan.";
  }
}

async function CurrentPlan() {
  const [usage, billing] = await Promise.all([getUsage(), getBilling()]);
  const plan = getPlan(usage.planId);
  const sub = billing.subscription;
  const status = sub ? STATUS[sub.status] : null;
  const renewal = sub ? renewalLine(sub) : null;

  return (
    <section className="relative grid gap-6 overflow-hidden rounded-card border bg-card p-6 shadow-card sm:grid-cols-[1fr_18rem] sm:items-center">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-brand-subtle via-card to-card" aria-hidden="true" />
      <div className="relative flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-card bg-primary text-primary-foreground shadow-button" aria-hidden="true">
          <CreditCard className="size-6" />
        </span>
        <div className="min-w-0">
          <p className="text-eyebrow text-muted-foreground">Current plan</p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-title-sm text-foreground">
            <span>
              {plan.name} <span className="text-body font-normal text-muted-foreground">· ${plan.priceMonthly}/month</span>
            </span>
            {status && sub?.status !== "canceled" && <Badge variant={status.variant}>{status.label}</Badge>}
          </p>
          <p className="mt-1 text-body text-muted-foreground">
            {plan.analysesPerMonth} analyses per month. Unused analyses don&apos;t roll over.
          </p>
          {renewal && <p className="mt-1 text-body text-foreground">{renewal}</p>}
          {billing.configured && sub && (
            <ManageBillingButton className="mt-4 inline-block" />
          )}
        </div>
      </div>
      <div className="relative rounded-card border bg-background p-4">
        <p className="text-label text-foreground tabular">
          {usage.used} of {usage.limit} analyses
        </p>
        <UsageBar used={usage.used} limit={usage.limit} className="mt-3" />
        <p className="mt-2 text-caption text-muted-foreground">Resets on the 1st of each month (UTC).</p>
      </div>
    </section>
  );
}

async function PlanCardsForUser() {
  const [usage, billing] = await Promise.all([getUsage(), getBilling()]);
  if (!billing.configured || !billing.client || !billing.prices) {
    return <PlanCards currentPlanId={usage.planId} actions={{ free: <CurrentOrDisabled isCurrent={usage.planId === "free"} /> }} />;
  }

  const prices = billing.prices;
  const sub = billing.subscription;
  const live = sub && sub.status !== "canceled" ? sub : null;
  const actions: Partial<Record<PlanId, React.ReactNode>> = {};

  for (const id of PAID_PLAN_IDS) {
    const name = getPlan(id).name;
    if (id === usage.planId) continue; // "Your current plan"
    if (!live) {
      actions[id] = <CheckoutButton priceId={prices[id]} label={`Upgrade to ${name}`} />;
    } else if (live.status === "paused") {
      actions[id] = <DisabledButton label="Subscription paused" />;
    } else if (live.cancelAtPeriodEnd) {
      actions[id] = <DisabledButton label="Cancellation scheduled" />;
    } else {
      actions[id] = <ChangePlanButton priceId={prices[id]} from={live.plan} to={id} />;
    }
  }
  actions.free = !live ? (
    <CurrentOrDisabled isCurrent={usage.planId === "free"} />
  ) : live.cancelAtPeriodEnd ? (
    // Already canceled at period end: don't offer to cancel again.
    <DisabledButton label={live.currentPeriodEnd ? `Free from ${formatDate(live.currentPeriodEnd)}` : "Cancellation scheduled"} />
  ) : (
    <ManageBillingButton label="Cancel in Manage billing" size="lg" />
  );

  const currentNote =
    live?.cancelAtPeriodEnd && live.currentPeriodEnd ? `Cancels on ${formatDate(live.currentPeriodEnd)}` : undefined;

  return (
    <BillingCheckoutProvider client={billing.client}>
      <PlanCards currentPlanId={usage.planId} actions={actions} currentNote={currentNote} />
    </BillingCheckoutProvider>
  );
}

function DisabledButton({ label }: { label: string }) {
  return (
    <Button className="w-full" size="lg" variant="secondary" disabled>
      {label}
    </Button>
  );
}

function CurrentOrDisabled({ isCurrent }: { isCurrent: boolean }) {
  return <DisabledButton label={isCurrent ? "Your current plan" : "Free plan"} />;
}
