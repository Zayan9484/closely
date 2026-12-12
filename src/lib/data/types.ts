import type { PlanId } from "@/config/plans";

export type AnalysisStatus = "processing" | "completed" | "failed";

/** One row in an analysis list (dashboard, history). */
export type AnalysisSummary = {
  id: string;
  title: string;
  prospectCompany: string | null;
  createdAt: string; // ISO
  status: AnalysisStatus;
  interestScore: number | null;
  buyingSignalCount: number;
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
  recent: AnalysisSummary[];
};

export type Viewer = {
  name: string;
  email: string;
  initials: string;
};
