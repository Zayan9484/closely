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
        actions={
          sandbox ? (
            // Wrapped: PageHeader stretches its direct children to full width on mobile.
            <div>
              <TestModeBadge />
            </div>
          ) : undefined
        }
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

      <Suspense fallback={<Skeleton className="h-52 rounded-card" />}>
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

/** The "Billing" row: what happens next with the subscription, in a few words. */
function billingStatus(sub: BillingSummary["subscription"]): string {
  if (!sub) return "No subscription";
  const end = sub.currentPeriodEnd ? formatDate(sub.currentPeriodEnd) : null;
  switch (sub.status) {
    case "active":
    case "trialing":
      if (!end) return "Active";
      return sub.cancelAtPeriodEnd ? `Cancels on ${end}` : `Renews on ${end}`;
    case "past_due":
      return "Payment past due";
    case "paused":
      return "Paused";
    case "canceled":
      return "Subscription ended";
  }
}

/** A sentence for states that need the user to know or do something. */
function billingNote(sub: BillingSummary["subscription"]): string | null {
  if (!sub) return null;
  if ((sub.status === "active" || sub.status === "trialing") && sub.cancelAtPeriodEnd) {
    return `You keep ${getPlan(sub.plan).name} until then, then move to Free.`;
  }
  if (sub.status === "past_due") return "Paddle will retry the payment. Update your payment method in Manage billing to keep your plan.";
  if (sub.status === "paused") return "You're on the Free allowance until it resumes.";
  return null;
}

async function CurrentPlan() {
  const [usage, billing] = await Promise.all([getUsage(), getBilling()]);
  const plan = getPlan(usage.planId);
  const sub = billing.subscription;
  const status = sub && sub.status !== "canceled" ? STATUS[sub.status] : null;
  const note = billingNote(sub);
  const details: { label: string; value: string }[] = [
    { label: "Monthly allowance", value: `${plan.analysesPerMonth} analyses` },
    { label: "Unused analyses", value: "Don't roll over" },
    { label: "Billing", value: billingStatus(sub) },
  ];

  return (
    <section
      aria-labelledby="current-plan-title"
      className="relative grid overflow-hidden rounded-card border bg-card shadow-card lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_17rem]"
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-brand-subtle via-card to-card" aria-hidden="true" />

      {/* Plan */}
      <div className="relative flex flex-col gap-5 p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-primary text-primary-foreground shadow-button" aria-hidden="true">
            <CreditCard className="size-5" />
          </span>
          <p className="text-eyebrow text-muted-foreground">Current plan</p>
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 id="current-plan-title" className="text-headline text-foreground">
              {plan.name}
            </h2>
            {status && <Badge variant={status.variant}>{status.label}</Badge>}
          </div>
          <p className="mt-1 flex items-baseline gap-1 text-muted-foreground">
            <span className="text-card-title text-foreground tabular">${plan.priceMonthly}</span>
            <span className="text-meta">/ month</span>
          </p>
        </div>
        {billing.configured && sub && <ManageBillingButton className="mt-auto self-start" />}
      </div>

      {/* Details */}
      <div className="relative flex flex-col justify-center border-t px-6 py-5 lg:border-t-0 lg:border-l lg:py-6">
        <dl className="divide-y">
          {details.map((row) => (
            <div key={row.label} className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0">
              <dt className="text-meta text-muted-foreground">{row.label}</dt>
              <dd className="text-right text-subheading text-foreground tabular">{row.value}</dd>
            </div>
          ))}
        </dl>
        {note && <p className="mt-4 text-meta text-muted-foreground">{note}</p>}
      </div>

      {/* Usage */}
      <div className="relative border-t p-6 lg:border-t-0 lg:border-l">
        <p className="text-eyebrow text-muted-foreground">This month</p>
        <p className="mt-3 flex items-baseline gap-1.5 tabular">
          <span className="text-metric text-foreground">{usage.used}</span>
          <span className="text-card-title text-muted-foreground">/ {usage.limit}</span>
        </p>
        <p className="text-meta text-muted-foreground">analyses used</p>
        <UsageBar used={usage.used} limit={usage.limit} className="mt-4" />
        <p className="mt-2.5 text-caption text-muted-foreground">Resets on the 1st of each month (UTC)</p>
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
