import type { AnalysisSummary } from "@/lib/data/types";
import { getPreviewReport, PREVIEW_REPORT_SAMPLE_IDS } from "@/lib/data/preview-reports";
import { getSampleConversation } from "@/lib/samples";

/**
 * Sample analyses shown in preview mode. Entirely fictional, and the UI
 * labels them "Preview · sample data". Each has a full sample report.
 *
 * Dates are relative to "now" so the "this month" numbers stay plausible
 * whenever the preview is opened.
 */
const DAYS_AGO: Record<string, number> = {
  "cloud-migration-discovery": 1,
  "security-readiness-call": 4,
  "agency-website-retainer": 19,
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function previewAnalyses(now: Date): AnalysisSummary[] {
  return PREVIEW_REPORT_SAMPLE_IDS.map((id) => {
    const sample = getSampleConversation(id)!;
    const report = getPreviewReport(id)!;
    return {
      id,
      title: sample.title,
      prospectCompany: sample.prospect.company,
      createdAt: new Date(now.getTime() - (DAYS_AGO[id] ?? 30) * DAY_MS).toISOString(),
      status: "completed" as const,
      interestScore: report.result.interest.score,
      callScore: report.result.call_score?.score ?? null,
      buyingSignalCount: report.result.buying_signals.length,
    };
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export const PREVIEW_VIEWER = {
  name: "Preview",
  email: "Not signed in",
  initials: "P",
};
