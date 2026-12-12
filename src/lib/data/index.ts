import "server-only";

import { connection } from "next/server";

import { getPlan, type PlanId } from "@/config/plans";
import { requireUser } from "@/lib/auth";
import { startOfNextUtcMonth, startOfUtcMonth } from "@/lib/dates";
import { PREVIEW_VIEWER, previewAnalyses } from "@/lib/data/preview-data";
import type { AnalysisSummary, DashboardStats, UsageSummary, Viewer } from "@/lib/data/types";
import { isPreviewMode } from "@/lib/preview";
import { createClient } from "@/lib/supabase/server";

/**
 * Data-access seam. Pages and components read through these functions and
 * never know which mode is active.
 *
 * Preview mode returns fictional sample data. Real mode verifies the user on
 * every call (getClaims via requireUser) and reads Supabase with that user's
 * session, so Row Level Security applies.
 *
 * Milestone 2 Phase A: analyses aren't stored yet, so real mode reports none.
 */

type Options = {
  /** Preview only: pretend the account has no analyses (empty-state check). */
  empty?: boolean;
};

const PLAN_IDS: PlanId[] = ["free", "starter", "growth", "business"];

type Profile = { fullName: string | null; plan: PlanId };

async function now(): Promise<Date> {
  // Dates relative to "now" are request-time data.
  await connection();
  return new Date();
}

async function getProfile(userId: string): Promise<Profile> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("full_name, plan").eq("id", userId).maybeSingle();
  const plan = PLAN_IDS.includes(data?.plan as PlanId) ? (data!.plan as PlanId) : "free";
  return { fullName: (data?.full_name as string | null) ?? null, plan };
}

function summarizeMonth(all: AnalysisSummary[], at: Date, planId: PlanId) {
  const monthStart = startOfUtcMonth(at).getTime();
  const thisMonth = all.filter((a) => new Date(a.createdAt).getTime() >= monthStart);
  const used = thisMonth.filter((a) => a.status !== "failed").length;
  const completed = thisMonth.filter((a) => a.status === "completed");
  const scores = completed.map((a) => a.interestScore).filter((s): s is number => s !== null);

  const usage: UsageSummary = {
    planId,
    used,
    limit: getPlan(planId).analysesPerMonth,
    resetsAt: startOfNextUtcMonth(at).toISOString(),
  };

  return {
    usage,
    analysesThisMonth: completed.length,
    buyingSignals: completed.length ? completed.reduce((sum, a) => sum + a.buyingSignalCount, 0) : null,
    avgInterest: scores.length ? Math.round(scores.reduce((s, n) => s + n, 0) / scores.length) : null,
  };
}

/** Analyses visible to the current viewer, newest first, plus their plan. */
async function loadAnalyses(opts: Options): Promise<{ at: Date; planId: PlanId; analyses: AnalysisSummary[] }> {
  const at = await now();
  if (isPreviewMode()) {
    return { at, planId: "free", analyses: opts.empty ? [] : previewAnalyses(at) };
  }
  const user = await requireUser();
  const profile = await getProfile(user.id);
  // Phase B replaces this with a query on the `analyses` table.
  return { at, planId: profile.plan, analyses: [] };
}

export async function listAnalyses(opts: Options = {}): Promise<AnalysisSummary[]> {
  return (await loadAnalyses(opts)).analyses;
}

export async function getUsage(opts: Options = {}): Promise<UsageSummary> {
  const { at, planId, analyses } = await loadAnalyses(opts);
  return summarizeMonth(analyses, at, planId).usage;
}

export async function getDashboardStats(opts: Options = {}): Promise<DashboardStats> {
  const { at, planId, analyses } = await loadAnalyses(opts);
  return { ...summarizeMonth(analyses, at, planId), recent: analyses.slice(0, 5) };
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
  const profile = await getProfile(user.id);
  return {
    name: profile.fullName || user.email,
    email: user.email,
    initials: initialsFrom(profile.fullName, user.email),
  };
}
