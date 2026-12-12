import type { Metadata } from "next";
import { Info } from "lucide-react";

import { CreditsMeter } from "@/components/app/credits-meter";
import { PageHeader } from "@/components/app/page-header";
import { PlanCards } from "@/components/shared/plan-cards";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { getPlan } from "@/config/plans";
import { getPreviewAccount } from "@/lib/account";

export const metadata: Metadata = { title: "Billing & plan" };

export default function BillingPage() {
  const account = getPreviewAccount();
  const plan = getPlan(account.planId);

  return (
    <div className="space-y-8">
      <PageHeader title="Billing & plan" description="Manage your subscription and monthly analysis allowance." />

      <Alert className="border-opportunity/25 bg-opportunity/[0.05] px-3.5 py-3">
        <Info className="text-opportunity" />
        <AlertTitle>Paid plans aren&apos;t available yet</AlertTitle>
        <AlertDescription>
          Payments haven&apos;t been set up, so upgrades are turned off. Nothing on this page will charge you.
        </AlertDescription>
      </Alert>

      <section className="grid gap-4 rounded-xl border bg-card p-5 shadow-soft sm:grid-cols-[1fr_18rem] sm:items-center sm:p-6">
        <div>
          <p className="eyebrow">Current plan</p>
          <h2 className="mt-2 text-xl font-semibold">
            {plan.name}{" "}
            <span className="text-base font-normal text-muted-foreground tabular">
              · ${plan.priceMonthly}/month
            </span>
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {plan.analysesPerMonth} analyses per month. Unused analyses don&apos;t roll over.
          </p>
        </div>
        <CreditsMeter account={account} className="bg-surface shadow-none [&>a]:hidden" />
      </section>

      <section aria-labelledby="plans-heading">
        <h2 id="plans-heading" className="text-base font-semibold">
          All plans
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Prices in USD, billed monthly.</p>
        <PlanCards className="mt-5 sm:grid-cols-2 xl:grid-cols-4" currentPlanId={account.planId} paidDisabled />
      </section>
    </div>
  );
}
