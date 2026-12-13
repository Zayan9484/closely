"use server";

import { redirect } from "next/navigation";
import { ApiError } from "@paddle/paddle-node-sdk";

import { getAuthUser } from "@/lib/auth";
import { blocksNewCheckout, isSubscriptionStatus, prorationFor, resolveAllowedPrice, type PaidPlanId } from "@/lib/billing/config";
import { getBillingConfig, getPaddle } from "@/lib/billing/server";
import { getPlan, type PlanId } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * Billing server actions. None of them changes a plan: they open Paddle's
 * checkout, ask Paddle to change a subscription or open the customer portal.
 * profiles.plan changes only when a verified webhook says so.
 */

type Failure = { ok: false; message: string };

const NOT_AVAILABLE: Failure = { ok: false, message: "Paid plans aren't available yet. Nothing was charged." };
const SIGNED_OUT: Failure = { ok: false, message: "Your session has ended. Sign in again." };
const INVALID_PLAN: Failure = { ok: false, message: "That plan isn't available. Refresh the page and try again." };

const PAID_PLANS = new Set<PlanId>(["starter", "growth", "business"]);

type SubscriptionRow = {
  paddle_customer_id: string;
  paddle_subscription_id: string;
  status: string;
  plan: string;
};

/** The user's subscription row, read with the secret key and scoped to the verified user id. */
async function loadSubscription(userId: string): Promise<SubscriptionRow | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("subscriptions")
    .select("paddle_customer_id, paddle_subscription_id, status, plan")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`subscriptions read failed (${error.code ?? "unknown"})`);
  return (data as SubscriptionRow | null) ?? null;
}

function paddleErrorCode(error: unknown): string {
  if (error instanceof ApiError) return error.code ?? "api_error";
  return error instanceof Error ? error.name : "unknown";
}

export type CheckoutStart =
  | { ok: true; priceId: string; plan: PaidPlanId; email: string; userId: string }
  | Failure;

/**
 * Validates the user and the price before the client opens Paddle's overlay
 * checkout. The price must be one of the three configured monthly prices.
 */
export async function startCheckout(priceId: unknown): Promise<CheckoutStart> {
  const config = getBillingConfig();
  if (!config) return NOT_AVAILABLE;
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

  const allowed = resolveAllowedPrice(priceId, config.prices);
  if (!allowed) {
    console.warn("[billing] checkout rejected: price not allowed");
    return INVALID_PLAN;
  }

  let existing: SubscriptionRow | null;
  try {
    existing = await loadSubscription(user.id);
  } catch (error) {
    console.error(`[billing] checkout failed: ${error instanceof Error ? error.message : "unknown"}`);
    return { ok: false, message: "We couldn't start checkout. Try again." };
  }
  if (existing && isSubscriptionStatus(existing.status) && blocksNewCheckout(existing.status)) {
    return {
      ok: false,
      message:
        existing.status === "paused"
          ? "Your subscription is paused. Resume it from Manage billing."
          : "You already have a subscription. Change your plan from this page instead.",
    };
  }

  return { ok: true, priceId: allowed.priceId, plan: allowed.plan, email: user.email, userId: user.id };
}

export type ChangePlanResult = { ok: true; plan: PaidPlanId } | Failure;

/**
 * Asks Paddle to move an existing subscription to another price. Upgrades are
 * prorated and charged now; downgrades are billed from the next period. The
 * plan itself changes when Paddle's subscription.updated webhook arrives.
 */
export async function changePlan(priceId: unknown): Promise<ChangePlanResult> {
  const config = getBillingConfig();
  if (!config) return NOT_AVAILABLE;
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

  const allowed = resolveAllowedPrice(priceId, config.prices);
  if (!allowed) {
    console.warn("[billing] plan change rejected: price not allowed");
    return INVALID_PLAN;
  }

  let sub: SubscriptionRow | null;
  try {
    sub = await loadSubscription(user.id);
  } catch (error) {
    console.error(`[billing] plan change failed: ${error instanceof Error ? error.message : "unknown"}`);
    return { ok: false, message: "We couldn't change your plan. Try again." };
  }
  if (!sub || (sub.status !== "active" && sub.status !== "trialing")) {
    return {
      ok: false,
      message:
        sub?.status === "past_due"
          ? "Your last payment didn't go through. Update your payment method in Manage billing first."
          : "You don't have an active subscription to change. Choose a plan to subscribe.",
    };
  }
  const current = (PAID_PLANS.has(sub.plan as PlanId) ? sub.plan : "free") as PlanId;
  if (current === allowed.plan) return { ok: false, message: `You're already on ${getPlan(allowed.plan).name}.` };

  try {
    await getPaddle(config).subscriptions.update(sub.paddle_subscription_id, {
      items: [{ priceId: allowed.priceId, quantity: 1 }],
      prorationBillingMode: prorationFor(current, allowed.plan),
    });
  } catch (error) {
    console.error(`[billing] plan change failed: paddle ${paddleErrorCode(error)}`);
    return {
      ok: false,
      message: "Paddle couldn't change your plan right now. Nothing was charged. Try again in a few minutes.",
    };
  }
  return { ok: true, plan: allowed.plan };
}

export type PortalState = { error: string | null };

/** Opens Paddle's customer portal (payment method, invoices, cancel) for the signed-in user. */
export async function openBillingPortal(): Promise<PortalState> {
  const config = getBillingConfig();
  if (!config) return { error: NOT_AVAILABLE.message };
  const user = await getAuthUser();
  if (!user) return { error: SIGNED_OUT.message };

  let url: string;
  try {
    const sub = await loadSubscription(user.id);
    if (!sub) return { error: "There's no billing account yet. It's created with your first subscription." };
    const session = await getPaddle(config).customerPortalSessions.create(sub.paddle_customer_id, [sub.paddle_subscription_id]);
    url = session.urls.general.overview;
  } catch (error) {
    console.error(`[billing] portal session failed: ${error instanceof ApiError ? `paddle ${paddleErrorCode(error)}` : error instanceof Error ? error.message : "unknown"}`);
    return { error: "We couldn't open the billing portal. Try again in a minute." };
  }
  // Paddle's portal links carry a short-lived token: never stored, only followed.
  redirect(url);
}

/** The signed-in user's current plan, for polling after checkout or a plan change. */
export async function getCurrentPlan(): Promise<{ plan: PlanId } | null> {
  if (!getBillingConfig()) return null;
  const user = await getAuthUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("plan").eq("id", user.id).maybeSingle();
  const plan = data?.plan as PlanId | undefined;
  return { plan: plan && (PAID_PLANS.has(plan) || plan === "free") ? plan : "free" };
}
