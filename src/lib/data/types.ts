import type { AnalysisResult } from "@/lib/ai/schema";
import type { PlanId } from "@/lib/plans";

export type AnalysisStatus = "processing" | "completed" | "failed";

/** One row in an analysis list (dashboard, history). */
export type AnalysisSummary = {
  id: string;
  title: string;
  prospectCompany: string | null;
  createdAt: string; // ISO
  status: AnalysisStatus;
  interestScore: number | null;
  /** 0–100 call score (v2 analyses only); null for older or incomplete analyses. */
  callScore: number | null;
  buyingSignalCount: number;
};

/** A full analysis, for the report page. */
export type AnalysisDetail = AnalysisSummary & {
  dealContext: string | null;
  transcript: string;
  completedAt: string | null;
  /** Null unless status is "completed" and the stored result is valid. */
  result: AnalysisResult | null;
  /** Safe, user-facing message for failed analyses. */
  errorMessage: string | null;
  /** True for fictional preview data. */
  isSample: boolean;
};

export type AnalysisPage = {
  items: AnalysisSummary[];
  page: number;
  pageCount: number;
  total: number;
};

export type UsageSummary = {
  planId: PlanId;
  used: number;
  limit: number;
  /** ISO date when the monthly allowance resets (start of next UTC month). */
  resetsAt: string;
};

export type DashboardStats = {
  usage: UsageSummary;
  /** Completed analyses created this month. */
  analysesThisMonth: number;
  /** Sum of buying signals this month; null when there are no analyses. */
  buyingSignals: number | null;
  /** Average interest (0–100) of completed analyses this month; null when none. */
  avgInterest: number | null;
  /** Average call score of completed v2 analyses this month; null when none. */
  avgCallScore: number | null;
  recent: AnalysisSummary[];
};

export type Viewer = {
  name: string;
  email: string;
  initials: string;
};

/** The top priorities from the latest completed analysis, for the sidebar "Next up" list. */
export type ActionPlan = {
  analysisId: string;
  title: string;
  prospectCompany: string | null;
  /** "brief" when taken from the lead strategist's priorities, else the analysis' next steps. */
  source: "brief" | "next_steps";
  items: { action: string; owner: string; timing: string }[];
};
