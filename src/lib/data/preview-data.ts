import type { AnalysisSummary, ImportedCallSummary } from "@/lib/data/types";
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

const HOUR_MS = 60 * 60 * 1000;

/** Fictional imported Retell calls for /calls in preview. The analyzed one opens a sample report. */
export function previewImportedCalls(now: Date): ImportedCallSummary[] {
  const at = (hoursAgo: number) => new Date(now.getTime() - hoursAgo * HOUR_MS).toISOString();
  return [
    { id: "preview-call-1", agentName: "Outbound SDR", startedAt: at(3), durationSeconds: 248, direction: "outbound", status: "not_analyzed", analysisId: null, analyzable: true },
    { id: "preview-call-2", agentName: "Inbound qualifier", startedAt: at(20), durationSeconds: 412, direction: "inbound", status: "not_analyzed", analysisId: null, analyzable: true },
    { id: "preview-call-3", agentName: "Outbound SDR", startedAt: at(26), durationSeconds: 31, direction: "outbound", status: "not_analyzed", analysisId: null, analyzable: false },
    { id: "preview-call-4", agentName: "Inbound qualifier", startedAt: at(24 * DAY_MS / HOUR_MS + 2), durationSeconds: 655, direction: "inbound", status: "analyzed", analysisId: "cloud-migration-discovery", analyzable: true },
  ];
}
