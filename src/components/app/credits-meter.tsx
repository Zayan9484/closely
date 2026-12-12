import Link from "next/link";
import { Zap } from "lucide-react";

import { getPlan } from "@/config/plans";
import { remainingAnalyses, type AccountSummary } from "@/lib/account";
import { cn } from "@/lib/utils";

export function CreditsMeter({ account, className }: { account: AccountSummary; className?: string }) {
  const plan = getPlan(account.planId);
  const remaining = remainingAnalyses(account);
  const pct = account.analysesLimit ? (account.analysesUsed / account.analysesLimit) * 100 : 0;
  const exhausted = remaining === 0;

  return (
    <div className={cn("rounded-xl border bg-card p-3.5 shadow-soft", className)}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-muted-foreground">{plan.name} plan</p>
        <p className="text-xs text-muted-foreground tabular">
          <span className={cn("font-semibold text-foreground", exhausted && "text-objection")}>
            {account.analysesUsed}
          </span>{" "}
          / {account.analysesLimit}
        </p>
      </div>
      <div
        className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-foreground/8"
        role="progressbar"
        aria-label="Analyses used this month"
        aria-valuemin={0}
        aria-valuemax={account.analysesLimit}
        aria-valuenow={account.analysesUsed}
      >
        <div
          className={cn("h-full rounded-full transition-[width] duration-500", exhausted ? "bg-objection" : "bg-brand")}
          style={{ width: `${Math.max(pct, 0)}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-muted-foreground tabular">
        {exhausted ? "No analyses left this month" : `${remaining} analyses left this month`}
      </p>
      {plan.id !== "business" && (
        <Link
          href="/billing"
          className="mt-3 flex items-center justify-center gap-1.5 rounded-lg border bg-surface py-1.5 text-xs font-medium transition-colors hover:bg-muted"
        >
          <Zap className="size-3.5 text-brand" aria-hidden="true" />
          Upgrade plan
        </Link>
      )}
    </div>
  );
}
