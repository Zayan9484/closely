/**
 * Billing (Paddle Billing) configuration and rules. Pure functions, unit-tested.
 *
 * Billing is "configured" only when every Paddle variable is set, the app is
 * in real mode (Supabase) and the secret key exists (the webhook writes with
 * it). Otherwise the UI falls back to "Available soon" and every billing
 * server action refuses, so nothing breaks.
 */

import type { PlanId } from "@/lib/plans";

export type PaidPlanId = Exclude<PlanId, "free">;
export type PaddleEnvironment = "sandbox" | "production";

export const PAID_PLAN_IDS: PaidPlanId[] = ["starter", "growth", "business"];

export type BillingConfig = {
  environment: PaddleEnvironment;
  apiKey: string;
  webhookSecret: string;
  clientToken: string;
  clientEnvironment: PaddleEnvironment;
  prices: Record<PaidPlanId, string>;
};

type Env = Record<string, string | undefined>;

/** Names of the env vars billing needs, in .env.example order. */
export const BILLING_ENV_VARS = [
  "PADDLE_ENVIRONMENT",
  "PADDLE_API_KEY",
  "PADDLE_WEBHOOK_SECRET",
  "NEXT_PUBLIC_PADDLE_CLIENT_TOKEN",
  "NEXT_PUBLIC_PADDLE_ENVIRONMENT",
  "PADDLE_PRICE_STARTER",
  "PADDLE_PRICE_GROWTH",
  "PADDLE_PRICE_BUSINESS",
] as const;

function parseEnvironment(value: string | undefined): PaddleEnvironment | null {
  const v = value?.trim();
  return v === "sandbox" || v === "production" ? v : null;
}

/**
 * Reads the Paddle config from an env object. Null when anything is missing
 * or invalid. `NEXT_PUBLIC_*` must be read as literals elsewhere for Next to
 * inline them; on the server, process.env has them at runtime too.
 */
export function readBillingConfig(env: Env): BillingConfig | null {
  const environment = parseEnvironment(env.PADDLE_ENVIRONMENT);
  const clientEnvironment = parseEnvironment(env.NEXT_PUBLIC_PADDLE_ENVIRONMENT);
  const apiKey = env.PADDLE_API_KEY?.trim();
  const webhookSecret = env.PADDLE_WEBHOOK_SECRET?.trim();
  const clientToken = env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN?.trim();
  const starter = env.PADDLE_PRICE_STARTER?.trim();
  const growth = env.PADDLE_PRICE_GROWTH?.trim();
  const business = env.PADDLE_PRICE_BUSINESS?.trim();
  if (!environment || !clientEnvironment || !apiKey || !webhookSecret || !clientToken || !starter || !growth || !business) {
    return null;
  }
  // Server and client must point at the same Paddle environment.
  if (environment !== clientEnvironment) return null;
  // Three distinct prices, or price → plan mapping would be ambiguous.
  if (new Set([starter, growth, business]).size !== 3) return null;
  return {
    environment,
    apiKey,
    webhookSecret,
    clientToken,
    clientEnvironment,
    prices: { starter, growth, business },
  };
}

/** Names of the billing env vars that are missing or invalid (names only, never values). */
export function missingBillingEnv(env: Env): string[] {
  return BILLING_ENV_VARS.filter((name) => {
    const value = env[name]?.trim();
    if (!value) return true;
    if (name.endsWith("ENVIRONMENT")) return parseEnvironment(value) === null;
    return false;
  });
}

/** The plan a Paddle price belongs to, or null for a price that isn't one of ours. */
export function planForPriceId(priceId: string | null | undefined, prices: Record<PaidPlanId, string>): PaidPlanId | null {
  if (!priceId) return null;
  return PAID_PLAN_IDS.find((plan) => prices[plan] === priceId) ?? null;
}

/**
 * Validates a price id sent by the client: it must be exactly one of the
 * three configured monthly prices. Anything else is rejected.
 */
export function resolveAllowedPrice(
  priceId: unknown,
  prices: Record<PaidPlanId, string>
): { priceId: string; plan: PaidPlanId } | null {
  if (typeof priceId !== "string" || priceId.length > 100) return null;
  const plan = planForPriceId(priceId, prices);
  return plan ? { priceId, plan } : null;
}

export type SubscriptionStatus = "active" | "trialing" | "past_due" | "paused" | "canceled";
export const SUBSCRIPTION_STATUSES: SubscriptionStatus[] = ["active", "trialing", "past_due", "paused", "canceled"];

export function isSubscriptionStatus(value: unknown): value is SubscriptionStatus {
  return typeof value === "string" && (SUBSCRIPTION_STATUSES as string[]).includes(value);
}

/**
 * The plan the quota should use for a subscription in this state:
 * - active / trialing: the subscribed plan
 * - past_due: the subscribed plan (grace while Paddle retries the payment)
 * - paused / canceled: free
 */
export function planForStatus(status: SubscriptionStatus, plan: PaidPlanId): PlanId {
  switch (status) {
    case "active":
    case "trialing":
    case "past_due":
      return plan;
    case "paused":
    case "canceled":
      return "free";
  }
}

const RANK: Record<PlanId, number> = { free: 0, starter: 1, growth: 2, business: 3 };

export function isUpgrade(from: PlanId, to: PlanId): boolean {
  return RANK[to] > RANK[from];
}

/**
 * Proration for a plan change on an existing subscription. Upgrades are
 * charged now, prorated. Downgrades are billed from the next billing period:
 * nothing is charged now and the unused time is credited on the next bill.
 *
 * Paddle Billing has no API to schedule an item change for the next period
 * (scheduled changes are only cancel, pause and resume), so a downgrade's
 * new plan, and its lower allowance, applies as soon as Paddle confirms it.
 */
export function prorationFor(from: PlanId, to: PlanId): "prorated_immediately" | "prorated_next_billing_period" {
  return isUpgrade(from, to) ? "prorated_immediately" : "prorated_next_billing_period";
}

/** A subscription that a new checkout must not duplicate (use "change plan" instead). */
export function blocksNewCheckout(status: SubscriptionStatus | null | undefined): boolean {
  return status === "active" || status === "trialing" || status === "past_due" || status === "paused";
}
