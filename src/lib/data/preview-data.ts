import type { AnalysisSummary } from "@/lib/data/types";

/**
 * Sample analyses shown in preview mode. Entirely fictional, and the UI
 * labels them "Preview · sample data". The first three correspond to the
 * synthetic transcripts in `src/lib/samples.ts`.
 *
 * Dates are relative to "now" so the "this month" numbers stay plausible
 * whenever the preview is opened.
 */
type PreviewAnalysis = Omit<AnalysisSummary, "createdAt"> & { daysAgo: number };

const PREVIEW_ANALYSES: PreviewAnalysis[] = [
  {
    id: "preview-cloud-migration",
    title: "Cloud migration discovery call",
    prospectCompany: "Kestrel Freight",
    daysAgo: 1,
    status: "completed",
    interestScore: 78,
    buyingSignalCount: 4,
  },
  {
    id: "preview-security-readiness",
    title: "SOC 2 readiness and penetration testing",
    prospectCompany: "Ledgerline",
    daysAgo: 4,
    status: "completed",
    interestScore: 58,
    buyingSignalCount: 3,
  },
  {
    id: "preview-agency-retainer",
    title: "Website redesign and SEO retainer",
    prospectCompany: "Halvorsen Pumps",
    daysAgo: 19,
    status: "completed",
    interestScore: 71,
    buyingSignalCount: 5,
  },
  {
    id: "preview-soc-renewal",
    title: "Managed SOC renewal check-in",
    prospectCompany: "Brightwater Clinics",
    daysAgo: 27,
    status: "completed",
    interestScore: 34,
    buyingSignalCount: 1,
  },
  {
    id: "preview-data-platform",
    title: "Data platform scoping call",
    prospectCompany: "Corvid Analytics",
    daysAgo: 36,
    status: "completed",
    interestScore: 62,
    buyingSignalCount: 3,
  },
  {
    id: "preview-qbr",
    title: "Quarterly business review",
    prospectCompany: "Ostrava Logistics",
    daysAgo: 44,
    status: "completed",
    interestScore: 45,
    buyingSignalCount: 2,
  },
];

const DAY_MS = 24 * 60 * 60 * 1000;

export function previewAnalyses(now: Date): AnalysisSummary[] {
  return PREVIEW_ANALYSES.map(({ daysAgo, ...rest }) => ({
    ...rest,
    createdAt: new Date(now.getTime() - daysAgo * DAY_MS).toISOString(),
  }));
}

export const PREVIEW_VIEWER = {
  name: "Preview",
  email: "Not signed in",
  initials: "P",
};
