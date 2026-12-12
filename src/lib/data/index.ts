import { connection } from "next/server";

import { getPlan, type PlanId } from "@/config/plans";
import { startOfNextUtcMonth, startOfUtcMonth } from "@/lib/dates";
import { PREVIEW_VIEWER, previewAnalyses } from "@/lib/data/preview-data";
import type { AnalysisSummary, DashboardStats, UsageSummary, Viewer } from "@/lib/data/types";

/**
 * Data-access seam. Pages and components read through these functions and
 * never know which mode is active. Today only preview data exists; real
 * Supabase-backed implementations arrive in Milestone 2.
 */

type Options = {
  /** Preview only: pretend the account has no analyses (empty-state check). */
  empty?: boolean;
};

async function previewNow(): Promise<Date> {
  // Preview dates are relative to the current time, which is request-time data.
  await connection();
  return new Date();
}

function summarizeMonth(all: AnalysisSummary[], now: Date, planId: PlanId) {
  const monthStart = startOfUtcMonth(now).getTime();
  const thisMonth = all.filter((a) => new Date(a.createdAt).getTime() >= monthStart);
  const used = thisMonth.filter((a) => a.status !== "failed").length;
  const completed = thisMonth.filter((a) => a.status === "completed");
  const scores = completed.map((a) => a.interestScore).filter((s): s is number => s !== null);

  const usage: UsageSummary = {
    planId,
    used,
    limit: getPlan(planId).analysesPerMonth,
    resetsAt: startOfNextUtcMonth(now).toISOString(),
  };

  return {
    usage,
    analysesThisMonth: completed.length,
    buyingSignals: completed.length ? completed.reduce((sum, a) => sum + a.buyingSignalCount, 0) : null,
    avgInterest: scores.length ? Math.round(scores.reduce((s, n) => s + n, 0) / scores.length) : null,
  };
}

export async function listAnalyses(opts: Options = {}): Promise<AnalysisSummary[]> {
  const now = await previewNow();
  return opts.empty ? [] : previewAnalyses(now);
}

export async function getUsage(opts: Options = {}): Promise<UsageSummary> {
  const now = await previewNow();
  const all = opts.empty ? [] : previewAnalyses(now);
  return summarizeMonth(all, now, "free").usage;
}

export async function getDashboardStats(opts: Options = {}): Promise<DashboardStats> {
  const now = await previewNow();
  const all = opts.empty ? [] : previewAnalyses(now);
  return { ...summarizeMonth(all, now, "free"), recent: all.slice(0, 5) };
}

export async function getViewer(): Promise<Viewer> {
  return PREVIEW_VIEWER;
}
