/**
 * Subscription plans.
 *
 * This is the single source of truth for plan limits and pricing shown in
 * the UI. Each paid plan maps to a Paddle Billing monthly price
 * (PADDLE_PRICE_STARTER / _GROWTH / _BUSINESS, see src/lib/billing/config.ts);
 * credits are enforced server-side (src/app/actions/analyses.ts).
 */

export type PlanId = "free" | "starter" | "growth" | "business";

export type Plan = {
  id: PlanId;
  name: string;
  priceMonthly: number;
  analysesPerMonth: number;
  description: string;
  features: string[];
  highlighted?: boolean;
};

export const plans: Plan[] = [
  {
    id: "free",
    name: "Free",
    priceMonthly: 0,
    analysesPerMonth: 3,
    description: "Try evidence-backed analysis on a few real conversations.",
    features: [
      "3 analyses per month",
      "Full analysis report",
      "AI follow-up email drafts",
      "Synthetic sample conversations",
    ],
  },
  {
    id: "starter",
    name: "Starter",
    priceMonthly: 19,
    analysesPerMonth: 30,
    description: "For freelancers and consultants running a steady pipeline.",
    features: [
      "30 analyses per month",
      "Everything in Free",
      "Full analysis history",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    priceMonthly: 49,
    analysesPerMonth: 100,
    description: "For active sellers and small teams closing every week.",
    features: [
      "100 analyses per month",
      "Everything in Starter",
      "Lower cost per analysis",
    ],
    highlighted: true,
  },
  {
    id: "business",
    name: "Business",
    priceMonthly: 99,
    analysesPerMonth: 250,
    description: "For agencies and service providers with high call volume.",
    features: [
      "250 analyses per month",
      "Everything in Growth",
      "Lowest cost per analysis",
    ],
  },
];

/** Effective price per analysis, in dollars. Free plans return 0. */
export function costPerAnalysis(plan: Plan): number {
  return plan.priceMonthly === 0 ? 0 : plan.priceMonthly / plan.analysesPerMonth;
}

export function getPlan(id: PlanId): Plan {
  const plan = plans.find((p) => p.id === id);
  if (!plan) throw new Error(`Unknown plan: ${id}`);
  return plan;
}
