import { getPlan, type PlanId } from "@/config/plans";

/**
 * Account summary consumed by the app shell and dashboard.
 *
 * Milestone 1 has no authentication or database, so the app runs in an
 * explicit "preview" mode with an empty account. In Milestone 2 this module
 * is replaced by a server-only loader that reads the Supabase session and
 * the user's profile / usage rows.
 */
export type AccountSummary = {
  isPreview: boolean;
  user: { name: string; email: string; initials: string };
  planId: PlanId;
  analysesUsed: number;
  analysesLimit: number;
};

export function getPreviewAccount(): AccountSummary {
  const plan = getPlan("free");
  return {
    isPreview: true,
    user: { name: "Preview", email: "Not signed in", initials: "P" },
    planId: plan.id,
    analysesUsed: 0,
    analysesLimit: plan.analysesPerMonth,
  };
}

export function remainingAnalyses(account: AccountSummary): number {
  return Math.max(account.analysesLimit - account.analysesUsed, 0);
}
