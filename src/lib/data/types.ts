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
  /** Empty while a recording is still being transcribed. */
  transcript: string;
  /** Where the conversation came from: pasted text, a transcript file, an audio recording or a Retell AI call. */
  source: "paste" | "file" | "recording" | "retell";
  /** The uploaded file's name, for uploads. */
  sourceName: string | null;
  /** While processing: waiting for the transcript, or the agents are running. */
  stage: "transcribing" | "analyzing" | null;
  /** Only the first 60,000 characters were analyzed. */
  transcriptTruncated: boolean;
  recordingSeconds: number | null;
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

/** The viewer's billing state, for /billing. */
export type BillingSummary = {
  /** Paddle is fully configured and the app is in real mode: checkout is available. */
  configured: boolean;
  /** Configured against Paddle's sandbox: show "Test mode". */
  sandbox: boolean;
  /** Public Paddle.js settings (safe for the browser). Null when not configured. */
  client: { token: string; environment: "sandbox" | "production" } | null;
  /** Allowed monthly price per paid plan. Null when not configured. */
  prices: Record<"starter" | "growth" | "business", string> | null;
  /** Mirror of the Paddle subscription, written by the webhook. Null for users who never subscribed. */
  subscription: {
    status: "active" | "trialing" | "past_due" | "paused" | "canceled";
    plan: "starter" | "growth" | "business";
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
  } | null;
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

/** The viewer's Retell AI connection, for /integrations and /calls. The API key itself is never read. */
export type RetellConnection =
  | { status: "preview" }
  | { status: "disconnected" }
  | { status: "connected"; connectedAt: string; lastSyncedAt: string | null; lastSyncCount: number | null; importedCount: number };

export type ImportedCallStatus = "not_analyzed" | "analyzing" | "analyzed" | "failed";
export const IMPORTED_CALL_FILTERS = ["all", "not_analyzed", "analyzing", "analyzed", "failed"] as const;
export type ImportedCallFilter = (typeof IMPORTED_CALL_FILTERS)[number];

/** One imported call in the /calls table. */
export type ImportedCallSummary = {
  id: string;
  agentName: string | null;
  startedAt: string;
  durationSeconds: number | null;
  direction: "inbound" | "outbound" | "web" | null;
  status: ImportedCallStatus;
  analysisId: string | null;
  /** Long enough to analyze (200+ characters of transcript). */
  analyzable: boolean;
};

export type ImportedCallPage = {
  items: ImportedCallSummary[];
  page: number;
  pageCount: number;
  total: number;
  filter: ImportedCallFilter;
};
