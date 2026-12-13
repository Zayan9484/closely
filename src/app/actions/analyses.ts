"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";

import { runAnalysis } from "@/lib/ai/analyze";
import { AnalysisError, claudeConfigProblem, scrubForLog } from "@/lib/ai/claude";
import { PROMPT_VERSION } from "@/lib/ai/schema";
import { getAuthUser } from "@/lib/auth";
import { isBillingConfigured } from "@/lib/billing/server";
import { formatDate, formatShortDate } from "@/lib/dates";
import { getPlan, type PlanId } from "@/lib/plans";
import { isPreviewMode } from "@/lib/preview";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  COMPANY_MAX_CHARS,
  DEAL_CONTEXT_MAX_CHARS,
  TITLE_MAX_CHARS,
  TRANSCRIPT_MAX_CHARS,
  TRANSCRIPT_MIN_CHARS,
} from "@/lib/transcript";
import { countUsageWithLedger, isMissingTableError, monthWindow, type UsageEvent } from "@/lib/usage";

export type CreateAnalysisState =
  | { status: "idle" }
  | {
      status: "error";
      code: "preview" | "auth" | "invalid" | "not_configured" | "quota" | "failed";
      message: string;
      fieldErrors?: Record<string, string>;
    };

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label}: use ${max.toLocaleString("en-US")} characters or fewer.`)
    .transform((v) => v || null);

const InputSchema = z.object({
  title: optionalText(TITLE_MAX_CHARS, "Conversation name"),
  prospectCompany: optionalText(COMPANY_MAX_CHARS, "Prospect company"),
  dealContext: optionalText(DEAL_CONTEXT_MAX_CHARS, "Deal context"),
  transcript: z
    .string()
    .trim()
    .min(TRANSCRIPT_MIN_CHARS, `This transcript is too short to analyze reliably. Add at least ${TRANSCRIPT_MIN_CHARS} characters.`)
    .max(TRANSCRIPT_MAX_CHARS, `The limit is ${TRANSCRIPT_MAX_CHARS.toLocaleString("en-US")} characters per analysis.`),
});

/** User-facing copy for each failure. Never includes provider or stack details. */
function failureMessage(err: unknown): string {
  if (err instanceof AnalysisError) {
    switch (err.code) {
      case "timeout":
        return "The analysis took too long and was stopped.";
      case "rate_limited":
        return "The AI service is busy right now. Try again in a minute.";
      case "invalid_output":
        return "The AI returned a response we couldn't use.";
      case "refused":
        return "The AI declined to analyze this conversation.";
      case "not_configured":
        return "Analysis isn't configured on this server yet.";
      default:
        return "The AI service returned an error.";
    }
  }
  return "Something went wrong while analyzing.";
}

/**
 * Lifecycle: verify user → validate input → check quota → insert row
 * (processing) → redirect to the report; after the response, the Claude
 * agents run (after()) and the row is updated to completed or failed.
 *
 * Writes use the secret key, always scoped to the verified user's id.
 * Known limitation: two submits in the same instant can both pass the quota
 * check (no database-level lock yet).
 */
export async function createAnalysis(_prev: CreateAnalysisState, formData: FormData): Promise<CreateAnalysisState> {
  if (isPreviewMode()) {
    return { status: "error", code: "preview", message: "Analysis isn't available in preview. Nothing was sent or stored." };
  }

  const user = await getAuthUser();
  if (!user) return { status: "error", code: "auth", message: "Your session has expired. Sign in again to continue." };

  const parsed = InputSchema.safeParse({
    title: formData.get("title") ?? "",
    prospectCompany: formData.get("prospectCompany") ?? "",
    dealContext: formData.get("dealContext") ?? "",
    transcript: formData.get("transcript") ?? "",
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { status: "error", code: "invalid", message: "Check the highlighted fields.", fieldErrors };
  }
  const input = parsed.data;

  if (claudeConfigProblem() || !process.env.SUPABASE_SECRET_KEY) {
    console.error(
      `[analysis] not configured: ${claudeConfigProblem() ?? (process.env.SUPABASE_SECRET_KEY ? "unknown" : "SUPABASE_SECRET_KEY is not set")}`
    );
    return {
      status: "error",
      code: "not_configured",
      message: "Analysis isn't configured on this server yet. No credit was used.",
    };
  }

  const admin = createAdminClient();
  const at = new Date();

  // Quota: counted server-side from the usage ledger (deleted analyses still
  // count) plus this month's rows that have no ledger entry yet.
  const { start, end } = monthWindow(at);
  const [{ data: profile }, { data: monthRows, error: usageError }, ledger] = await Promise.all([
    admin.from("profiles").select("plan").eq("id", user.id).maybeSingle(),
    admin
      .from("analyses")
      .select("id, status, created_at")
      .eq("user_id", user.id)
      .gte("created_at", start.toISOString())
      .lt("created_at", end.toISOString()),
    admin
      .from("usage_events")
      .select("analysis_id, created_at")
      .eq("user_id", user.id)
      .gte("created_at", start.toISOString())
      .lt("created_at", end.toISOString()),
  ]);
  if (usageError || (ledger.error && !isMissingTableError(ledger.error))) {
    return { status: "error", code: "failed", message: "We couldn't check your usage. Try again. No credit was used." };
  }
  const plan = getPlan(((profile?.plan as PlanId | undefined) ?? "free") as PlanId);
  const used = countUsageWithLedger(monthRows ?? [], ledger.error ? null : ((ledger.data ?? []) as UsageEvent[]), at);
  if (used >= plan.analysesPerMonth) {
    return {
      status: "error",
      code: "quota",
      message: `You've used ${used} of ${plan.analysesPerMonth} ${plan.name.toLowerCase()} analyses this month. Your limit resets on ${formatShortDate(end.toISOString())}.${isBillingConfigured() ? "" : " Paid plans are coming soon."}`,
    };
  }

  const title = input.title ?? `Conversation on ${formatDate(at.toISOString())}`;
  const { data: row, error: insertError } = await admin
    .from("analyses")
    .insert({
      user_id: user.id,
      title,
      prospect_company: input.prospectCompany,
      deal_context: input.dealContext,
      transcript: input.transcript,
      status: "processing",
      prompt_version: PROMPT_VERSION,
    })
    .select("id, created_at")
    .single();
  if (insertError || !row) {
    return { status: "error", code: "failed", message: "We couldn't start the analysis. Try again. No credit was used." };
  }
  const id = row.id as string;
  const createdAt = row.created_at as string;
  const userId = user.id;

  // The agents run after the response is sent: the user lands on the report,
  // which shows progress and refreshes until the row is completed or failed.
  after(async () => {
    try {
      const outcome = await runAnalysis({
        title,
        prospectCompany: input.prospectCompany,
        dealContext: input.dealContext,
        transcript: input.transcript,
      });
      const { error: updateError } = await admin
        .from("analyses")
        .update({
          status: "completed",
          result: outcome.result,
          interest_score: outcome.interestScore,
          buying_signal_count: outcome.buyingSignalCount,
          model: outcome.model,
          prompt_version: PROMPT_VERSION,
          completed_at: new Date().toISOString(),
          error_message: null,
        })
        .eq("id", id)
        .eq("user_id", userId);
      if (updateError) throw new Error("update failed");
      // The credit is consumed now. The ledger entry outlives the analysis, so
      // deleting it later doesn't hand the credit back.
      const { error: ledgerError } = await admin
        .from("usage_events")
        .insert({ user_id: userId, analysis_id: id, created_at: createdAt });
      if (ledgerError && !isMissingTableError(ledgerError)) {
        console.error(`[analysis ${id}] usage event not recorded code=${ledgerError.code ?? "n/a"}`);
      }
    } catch (err) {
      const message = failureMessage(err);
      // Sanitized: error category + provider status/code + scrubbed reason.
      // Never transcript text, model output or the API key.
      console.error(
        err instanceof AnalysisError
          ? `[analysis ${id}] failed code=${err.code} ${err.diagnostic}`
          : `[analysis ${id}] failed code=internal error=${(err as Error)?.name ?? "unknown"} reason="${scrubForLog((err as Error)?.message ?? "")}"`
      );
      await admin
        .from("analyses")
        .update({ status: "failed", error_message: `${message} No credit was used.`, completed_at: new Date().toISOString() })
        .eq("id", id)
        .eq("user_id", userId);
    }
  });

  redirect(`/analyses/${id}`);
}

export type DeleteAnalysisState = { status: "idle" } | { status: "error"; message: string };

/** Deletes one of the viewer's analyses. RLS limits the delete to their own rows. */
export async function deleteAnalysis(id: string, redirectTo?: string): Promise<DeleteAnalysisState> {
  if (isPreviewMode()) return { status: "error", message: "Sample analyses can't be deleted in preview." };
  const user = await getAuthUser();
  if (!user) return { status: "error", message: "Your session has expired. Sign in again." };

  const supabase = await createClient();
  const { error, count } = await supabase.from("analyses").delete({ count: "exact" }).eq("id", id);
  if (error || !count) return { status: "error", message: "That analysis couldn't be deleted." };

  if (redirectTo) redirect(redirectTo);
  return { status: "idle" };
}
