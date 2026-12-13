import Link from "next/link";

import { EmptyState } from "@/components/app/empty-state";
import { TestModeBadge } from "@/components/billing/test-mode-badge";
import { Button } from "@/components/ui/button";
import { formatShortDate } from "@/lib/dates";
import type { UsageSummary } from "@/lib/data/types";
import { getPlan } from "@/lib/plans";

/**
 * Shown in place of the analysis form when the monthly allowance is used up.
 * Links to /billing only when billing is configured; otherwise it says paid
 * plans are coming soon.
 */
export function UpgradePrompt({
  usage,
  billingAvailable = false,
  sandbox = false,
}: {
  usage: UsageSummary;
  billingAvailable?: boolean;
  sandbox?: boolean;
}) {
  const plan = getPlan(usage.planId);
  const reset = `Your limit resets on ${formatShortDate(usage.resetsAt)}.`;
  return (
    <div className="rounded-card border bg-card shadow-card">
      <EmptyState
        title={`You've used ${usage.used} of ${usage.limit} ${plan.name.toLowerCase()} analyses this month`}
        description={
          billingAvailable
            ? `${reset} Upgrade your plan to keep analyzing now. Your existing reports stay available.`
            : `${reset} Paid plans are coming soon. Your existing reports stay available.`
        }
      >
        {billingAvailable && (
          <Button asChild>
            <Link href="/billing">Upgrade plan</Link>
          </Button>
        )}
        <Button asChild variant="secondary">
          <Link href="/analyses">View past analyses</Link>
        </Button>
        {billingAvailable && sandbox && <TestModeBadge className="self-center" />}
      </EmptyState>
    </div>
  );
}
