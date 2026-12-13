import "server-only";

import { io } from "next/cache";

import { AnalysisResultSchema } from "@/lib/ai/schema";
import { requireUser } from "@/lib/auth";
import { PREVIEW_VIEWER, previewAnalyses } from "@/lib/data/preview-data";
import { getPreviewReport } from "@/lib/data/preview-reports";
import type {
  ActionPlan,
  AnalysisDetail,
  AnalysisPage,
  AnalysisSummary,
  BillingSummary,
  DashboardStats,
  UsageSummary,
  Viewer,
} from "@/lib/data/types";
import { isSubscriptionStatus, PAID_PLAN_IDS, type PaidPlanId } from "@/lib/billing/config";
import { getBillingConfig } from "@/lib/billing/server";
import { getPlan, type PlanId } from "@/lib/plans";
import { isPreviewMode } from "@/lib/preview";
import { createClient } from "@/lib/supabase/server";
import { countUsageWithLedger, effectiveStatus, isMissingTableError, monthWindow, type UsageEvent } from "@/lib/usage";

/**
 * Data-access seam. Pages and components read through these functions and
 * never know which mode is active.
 *
 * Preview mode returns fictional sample data. Real mode verifies the user on
 * every call (getClaims via requireUser) and reads Supabase with that user's
 * session, so Row Level Security limits every query to their own rows.
 */

export const PAGE_SIZE = 20;

type Options = {
  /** Preview only: pretend the account has no analyses (empty-state check). */
  empty?: boolean;
};

const PLAN_IDS: PlanId[] = ["free", "starter", "growth", "business"];
// call_score is read from the stored result (v2 analyses); older rows return null.
const SUMMARY_COLUMNS =
  "id, title, prospect_company, created_at, status, processing_stage, analysis_started_at, interest_score, buying_signal_count, call_score:result->call_score->score";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type SummaryRow = {
  id: string;
  title: string;
  prospect_company: string | null;
  created_at: string;
  status: string;
  processing_stage?: string | null;
  analysis_started_at?: string | null;
  interest_score: number | null;
  buying_signal_count: number | null;
  call_score?: unknown;
};

async function now(): Promise<Date> {
  // Dates relative to "now" are request-time data: keep them out of the
  // prerendered shell.
  await io();
  return new Date();
}

function toSummary(row: SummaryRow, at: Date): AnalysisSummary {
  const status = effectiveStatus(row, at);
  return {
    id: row.id,
    title: row.title,
    prospectCompany: row.prospect_company,
    createdAt: row.created_at,
    status,
    interestScore: status === "completed" ? row.interest_score : null,
    callScore: status === "completed" && typeof row.call_score === "number" ? row.call_score : null,
    buyingSignalCount: status === "completed" ? (row.buying_signal_count ?? 0) : 0,
  };
}

async function getPlanId(userId: string): Promise<PlanId> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("plan").eq("id", userId).maybeSingle();
  return PLAN_IDS.includes(data?.plan as PlanId) ? (data!.plan as PlanId) : "free";
}

function usageFrom(
  rows: { id?: string; status: string; created_at: string }[],
  at: Date,
  planId: PlanId,
  events: UsageEvent[] | null = null
): UsageSummary {
  return {
    planId,
    used: countUsageWithLedger(rows, events, at),
    limit: getPlan(planId).analysesPerMonth,
    resetsAt: monthWindow(at).end.toISOString(),
  };
}

function monthStats(summaries: AnalysisSummary[], at: Date) {
  const { start } = monthWindow(at);
  const completed = summaries.filter(
    (a) => a.status === "completed" && new Date(a.createdAt).getTime() >= start.getTime()
  );
  const scores = completed.map((a) => a.interestScore).filter((s): s is number => s !== null);
  const callScores = completed.map((a) => a.callScore).filter((s): s is number => s !== null);
  return {
    analysesThisMonth: completed.length,
    buyingSignals: completed.length ? completed.reduce((sum, a) => sum + a.buyingSignalCount, 0) : null,
    avgInterest: scores.length ? Math.round(scores.reduce((s, n) => s + n, 0) / scores.length) : null,
    avgCallScore: callScores.length ? Math.round(callScores.reduce((s, n) => s + n, 0) / callScores.length) : null,
  };
}

/** This month's rows and usage events for the signed-in user (usage + stats). RLS scopes both to the user. */
async function loadMonthRows(at: Date): Promise<{ planId: PlanId; rows: SummaryRow[]; events: UsageEvent[] | null }> {
  const user = await requireUser();
  const supabase = await createClient();
  const { start, end } = monthWindow(at);
  const [planId, ledger, { data, error }] = await Promise.all([
    getPlanId(user.id),
    supabase.from("usage_events").select("analysis_id, created_at").gte("created_at", start.toISOString()).lt("created_at", end.toISOString()),
    supabase
      .from("analyses")
      .select(SUMMARY_COLUMNS)
      .gte("created_at", start.toISOString())
      .lt("created_at", end.toISOString())
      .order("created_at", { ascending: false }),
  ]);
  if (error) throw new Error("Couldn't load your analyses.");
  // Before migration 0003 is applied the ledger doesn't exist: fall back to counting rows.
  if (ledger.error && !isMissingTableError(ledger.error)) throw new Error("Couldn't load your usage.");
  const events = ledger.error ? null : ((ledger.data ?? []) as UsageEvent[]);
  return { planId, rows: (data ?? []) as SummaryRow[], events };
}

export async function listAnalyses({ page = 1, ...opts }: Options & { page?: number } = {}): Promise<AnalysisPage> {
  const at = await now();
  const current = Math.max(1, Math.floor(page) || 1);

  if (isPreviewMode()) {
    const all = opts.empty ? [] : previewAnalyses(at);
    const pageCount = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
    return { items: all.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE), page: current, pageCount, total: all.length };
  }

  await requireUser();
  const supabase = await createClient();
  const from = (current - 1) * PAGE_SIZE;
  const { data, error, count } = await supabase
    .from("analyses")
    .select(SUMMARY_COLUMNS, { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);
  if (error) throw new Error("Couldn't load your analyses.");
  const total = count ?? 0;
  return {
    items: ((data ?? []) as SummaryRow[]).map((r) => toSummary(r, at)),
    page: current,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    total,
  };
}

export async function getUsage(opts: Options = {}): Promise<UsageSummary> {
  const at = await now();
  if (isPreviewMode()) {
    const rows = (opts.empty ? [] : previewAnalyses(at)).map((a) => ({ status: a.status, created_at: a.createdAt }));
    return usageFrom(rows, at, "free");
  }
  const { planId, rows, events } = await loadMonthRows(at);
  return usageFrom(rows, at, planId, events);
}

export async function getDashboardStats(opts: Options = {}): Promise<DashboardStats> {
  const at = await now();

  if (isPreviewMode()) {
    const all = opts.empty ? [] : previewAnalyses(at);
    const rows = all.map((a) => ({ status: a.status, created_at: a.createdAt }));
    return { usage: usageFrom(rows, at, "free"), ...monthStats(all, at), recent: all.slice(0, 5) };
  }

  const [{ planId, rows, events }, recentPage] = await Promise.all([loadMonthRows(at), listAnalyses({ page: 1 })]);
  const monthSummaries = rows.map((r) => toSummary(r, at));
  return {
    usage: usageFrom(rows, at, planId, events),
    ...monthStats(monthSummaries, at),
    recent: recentPage.items.slice(0, 5),
  };
}

/** One analysis, or null when it doesn't exist or isn't the viewer's (RLS). */
export async function getAnalysis(id: string): Promise<AnalysisDetail | null> {
  const at = await now();

  if (isPreviewMode()) {
    const summary = previewAnalyses(at).find((a) => a.id === id);
    const report = summary ? getPreviewReport(id) : null;
    if (!summary || !report) return null;
    return {
      ...summary,
      dealContext: null,
      transcript: report.transcript,
      source: "paste",
      sourceName: null,
      stage: null,
      transcriptTruncated: false,
      recordingSeconds: null,
      completedAt: summary.createdAt,
      result: report.result,
      errorMessage: null,
      isSample: true,
    };
  }

  if (!UUID.test(id)) return null;
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("analyses")
    .select(`${SUMMARY_COLUMNS}, deal_context, transcript, completed_at, result, error_message, source, source_name, transcript_truncated, recording_seconds`)
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;

  const summary = toSummary(data as SummaryRow, at);
  let result = null;
  let errorMessage = (data.error_message as string | null) ?? null;
  if (summary.status === "completed") {
    const parsed = AnalysisResultSchema.safeParse(data.result);
    if (parsed.success) result = parsed.data;
    else errorMessage = "This report was saved in an older format and can't be displayed.";
  } else if (summary.status === "failed" && !errorMessage) {
    errorMessage = "The analysis didn't finish. No credit was used.";
  }

  return {
    ...summary,
    status: summary.status === "completed" && !result ? "failed" : summary.status,
    dealContext: (data.deal_context as string | null) ?? null,
    transcript: (data.transcript as string | null) ?? "",
    source: data.source === "file" || data.source === "recording" || data.source === "retell" ? data.source : "paste",
    sourceName: (data.source_name as string | null) ?? null,
    stage:
      summary.status === "processing" && (data.processing_stage === "transcribing" || data.processing_stage === "analyzing")
        ? data.processing_stage
        : null,
    transcriptTruncated: data.transcript_truncated === true,
    recordingSeconds: typeof data.recording_seconds === "number" ? data.recording_seconds : null,
    completedAt: (data.completed_at as string | null) ?? null,
    result,
    errorMessage,
    isSample: false,
  };
}

function initialsFrom(name: string | null, email: string): string {
  const source = name?.trim() || email.split("@")[0] || "?";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : source.slice(0, 2);
  return letters.toUpperCase();
}

export async function getViewer(): Promise<Viewer> {
  if (isPreviewMode()) return PREVIEW_VIEWER;
  const user = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
  const fullName = (data?.full_name as string | null) ?? null;
  return { name: fullName || user.email, email: user.email, initials: initialsFrom(fullName, user.email) };
}

/** Turns stored priorities or next steps (untrusted JSON) into plan items. */
function planItems(raw: unknown): ActionPlan["items"] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null && typeof (x as { action?: unknown }).action === "string")
    .map((x) => ({
      action: String(x.action),
      owner: typeof x.owner === "string" ? x.owner : "",
      timing: typeof x.timing === "string" ? x.timing : "",
    }))
    .filter((x) => x.action.trim().length > 0)
    .slice(0, 3);
}

/**
 * The latest completed analysis' top three actions: the deal brief's
 * priorities when there is a brief, otherwise its next steps. Null when the
 * viewer has no completed analysis.
 */
export async function getActionPlan(): Promise<ActionPlan | null> {
  const at = await now();

  if (isPreviewMode()) {
    const latest = previewAnalyses(at).find((a) => a.status === "completed");
    const result = latest ? getPreviewReport(latest.id)?.result : null;
    if (!latest || !result) return null;
    const fromBrief = planItems(result.brief?.priorities);
    const items = fromBrief.length ? fromBrief : planItems(result.next_steps);
    if (!items.length) return null;
    return { analysisId: latest.id, title: latest.title, prospectCompany: latest.prospectCompany, source: fromBrief.length ? "brief" : "next_steps", items };
  }

  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("analyses")
    .select("id, title, prospect_company, priorities:result->brief->priorities, next_steps:result->next_steps")
    .eq("status", "completed")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  const fromBrief = planItems(data.priorities);
  const items = fromBrief.length ? fromBrief : planItems(data.next_steps);
  if (!items.length) return null;
  return {
    analysisId: data.id as string,
    title: data.title as string,
    prospectCompany: (data.prospect_company as string | null) ?? null,
    source: fromBrief.length ? "brief" : "next_steps",
    items,
  };
}

/**
 * Billing state for /billing. The subscription row is read with the user's
 * session (RLS: own row only). Before migration 0004 is applied the table
 * doesn't exist yet: that reads as "no subscription".
 */
export async function getBilling(): Promise<BillingSummary> {
  const config = getBillingConfig();
  const base = {
    configured: Boolean(config),
    sandbox: config?.environment === "sandbox",
    client: config ? { token: config.clientToken, environment: config.clientEnvironment } : null,
    prices: config ? config.prices : null,
  };
  if (isPreviewMode()) return { ...base, subscription: null };

  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subscriptions")
    .select("status, plan, current_period_end, cancel_at_period_end")
    .maybeSingle();
  if (error || !data || !isSubscriptionStatus(data.status) || !PAID_PLAN_IDS.includes(data.plan as PaidPlanId)) {
    return { ...base, subscription: null };
  }
  return {
    ...base,
    subscription: {
      status: data.status,
      plan: data.plan as PaidPlanId,
      currentPeriodEnd: (data.current_period_end as string | null) ?? null,
      cancelAtPeriodEnd: Boolean(data.cancel_at_period_end),
    },
  };
}
