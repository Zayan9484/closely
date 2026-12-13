import "server-only";

import { claudeConfigProblem } from "@/lib/ai/claude";
import { getAuthUser } from "@/lib/auth";
import { isBillingConfigured } from "@/lib/billing/server";
import { formatShortDate } from "@/lib/dates";
import { getPlan, type PlanId } from "@/lib/plans";
import { isPreviewMode } from "@/lib/preview";
import type { createAdminClient } from "@/lib/supabase/admin";
import { isTranscriptionConfigured } from "@/lib/transcription/assemblyai";
import { countUsageWithLedger, isMissingTableError, monthWindow, type UsageEvent } from "@/lib/usage";

/**
 * Checks shared by every action that starts analyses (New analysis, uploads,
 * imported calls). A plain server module, not a "use server" file, so these
 * are never exposed as actions themselves.
 */

export type AnalysisErrorCode = "preview" | "auth" | "invalid" | "not_configured" | "quota" | "failed";

export type AnalysisActionError = {
  status: "error";
  code: AnalysisErrorCode;
  message: string;
  fieldErrors?: Record<string, string>;
};

/** Preview, signed-in user, server configuration. */
export async function gate(opts: { recordings?: boolean } = {}): Promise<{ userId: string } | AnalysisActionError> {
  if (isPreviewMode()) {
    return { status: "error", code: "preview", message: "Analysis isn't available in preview. Nothing was sent or stored." };
  }
  const user = await getAuthUser();
  if (!user) return { status: "error", code: "auth", message: "Your session has expired. Sign in again to continue." };
  const problem =
    claudeConfigProblem() ??
    (process.env.SUPABASE_SECRET_KEY ? null : "SUPABASE_SECRET_KEY is not set") ??
    (opts.recordings && !isTranscriptionConfigured() ? "ASSEMBLYAI_API_KEY is not set" : null);
  if (problem) {
    console.error(`[analysis] not configured: ${problem}`);
    return {
      status: "error",
      code: "not_configured",
      message: opts.recordings
        ? "Recording upload isn't configured on this server yet. No credit was used."
        : "Analysis isn't configured on this server yet. No credit was used.",
    };
  }
  return { userId: user.id };
}

/**
 * Quota: counted server-side from the usage ledger (deleted analyses still
 * count) plus this month's rows that have no ledger entry yet. `count`
 * analyses must all fit, so a batch either starts whole or not at all.
 * `noun` names the batch's items in the message ("files", "calls").
 */
export async function checkQuota(
  admin: ReturnType<typeof createAdminClient>,
  userId: string,
  count: number,
  at: Date,
  noun = "files"
): Promise<AnalysisActionError | null> {
  const { start, end } = monthWindow(at);
  const [{ data: profile }, { data: monthRows, error: usageError }, ledger] = await Promise.all([
    admin.from("profiles").select("plan").eq("id", userId).maybeSingle(),
    admin
      .from("analyses")
      .select("id, status, created_at, processing_stage, analysis_started_at")
      .eq("user_id", userId)
      .gte("created_at", start.toISOString())
      .lt("created_at", end.toISOString()),
    admin
      .from("usage_events")
      .select("analysis_id, created_at")
      .eq("user_id", userId)
      .gte("created_at", start.toISOString())
      .lt("created_at", end.toISOString()),
  ]);
  if (usageError || (ledger.error && !isMissingTableError(ledger.error))) {
    return { status: "error", code: "failed", message: "We couldn't check your usage. Try again. No credit was used." };
  }
  const plan = getPlan(((profile?.plan as PlanId | undefined) ?? "free") as PlanId);
  const used = countUsageWithLedger(monthRows ?? [], ledger.error ? null : ((ledger.data ?? []) as UsageEvent[]), at);
  if (used + count <= plan.analysesPerMonth) return null;
  const left = Math.max(plan.analysesPerMonth - used, 0);
  const resets = `Your limit resets on ${formatShortDate(end.toISOString())}.${isBillingConfigured() ? "" : " Paid plans are coming soon."}`;
  return {
    status: "error",
    code: "quota",
    message:
      count > 1 && left > 0
        ? `These ${count} ${noun} need ${count} analyses, but you have ${left} left this month. Remove ${count - left} or upgrade. ${resets}`
        : `You've used ${used} of ${plan.analysesPerMonth} ${plan.name.toLowerCase()} analyses this month. ${resets}`,
  };
}
