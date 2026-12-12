import Link from "next/link";
import { CalendarClock } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { Button } from "@/components/ui/button";
import { getPlan } from "@/config/plans";
import { formatShortDate } from "@/lib/dates";
import type { UsageSummary } from "@/lib/data/types";

/**
 * Shown in place of the analysis form when the monthly allowance is used up.
 * No upgrade/checkout action: billing isn't available yet.
 */
export function UpgradePrompt({ usage }: { usage: UsageSummary }) {
  const plan = getPlan(usage.planId);
  return (
    <div className="rounded-xl border bg-card">
      <EmptyState
        icon={CalendarClock}
        title={`You've used ${usage.used} of ${usage.limit} ${plan.name.toLowerCase()} analyses this month`}
        description={`Your limit resets on ${formatShortDate(usage.resetsAt)}. Paid plans are coming soon. Your existing reports stay available.`}
      >
        <Button asChild variant="outline">
          <Link href="/analyses">View past analyses</Link>
        </Button>
      </EmptyState>
    </div>
  );
}
