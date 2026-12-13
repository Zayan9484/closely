"use server";

import { redirect } from "next/navigation";
import { ApiError } from "@paddle/paddle-node-sdk";
import { z } from "zod";

import { getAuthUser } from "@/lib/auth";
import { blocksNewCheckout, isSubscriptionStatus, isUpgrade, prorationFor, resolveAllowedPrice, type PaidPlanId } from "@/lib/billing/config";
import { cardBrandLabel, createAttemptLimiter, createInFlightLock, formatPaddleAmount } from "@/lib/billing/guard";
import { verifyPassword } from "@/lib/billing/reauth";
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
 * The card itself is entered in Paddle's checkout, which runs the bank's
 * 3-D Secure check when the card requires it.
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

/** Password tries and plan changes per user: 6 per 15 minutes (per server instance). */
const changeAttempts = createAttemptLimiter({ max: 6, windowMs: 15 * 60 * 1000 });
/** One plan change at a time per user. */
const changeLock = createInFlightLock();

/** The user's subscription if it can be changed, or the reason it can't. */
async function changeableSubscription(
  userId: string,
  target: PaidPlanId
): Promise<{ ok: true; sub: SubscriptionRow; current: PlanId } | Failure> {
  let sub: SubscriptionRow | null;
  try {
    sub = await loadSubscription(userId);
  } catch (error) {
    console.error(`[billing] plan change failed: ${error instanceof Error ? error.message : "unknown"}`);
    return { ok: false, message: "We couldn't load your subscription. Try again." };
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
  if (current === target) return { ok: false, message: `You're already on ${getPlan(target).name}.` };
  return { ok: true, sub, current };
}

export type PlanChangePreview =
  | {
      ok: true;
      plan: PaidPlanId;
      upgrade: boolean;
      /** Charged to the saved payment method right away, e.g. "$29.99"; null when nothing is charged now. */
      chargeNow: string | null;
      /** Credit applied to the next bill (downgrades). */
      creditNext: string | null;
      /** The next regular bill on the new plan. */
      nextAmount: string | null;
      nextDate: string | null;
      /** The card Paddle will charge, when the API key may read transactions. */
      card: { brand: string; last4: string } | null;
    }
  | Failure;

/**
 * Asks Paddle what a plan change would cost before anything is charged, so
 * the confirmation shows the exact amount and the card on file. Read-only.
 */
export async function previewPlanChange(priceId: unknown): Promise<PlanChangePreview> {
  const config = getBillingConfig();
  if (!config) return NOT_AVAILABLE;
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;
  const allowed = resolveAllowedPrice(priceId, config.prices);
  if (!allowed) return INVALID_PLAN;
  const state = await changeableSubscription(user.id, allowed.plan);
  if (!state.ok) return state;

  const paddle = getPaddle(config);
  let preview;
  try {
    preview = await paddle.subscriptions.previewUpdate(state.sub.paddle_subscription_id, {
      items: [{ priceId: allowed.priceId, quantity: 1 }],
      prorationBillingMode: prorationFor(state.current, allowed.plan),
    });
  } catch (error) {
    console.error(`[billing] plan change preview failed: paddle ${paddleErrorCode(error)}`);
    return { ok: false, message: "We couldn't get the price for this change from Paddle. Try again in a minute." };
  }

  const currency = preview.currencyCode;
  const immediate = preview.immediateTransaction?.details.totals.grandTotal ?? null;
  const summary = preview.updateSummary?.result ?? null;
  const next = preview.nextTransaction;

  // The card on file, from the latest captured payment. Needs the API key's
  // transaction.read permission; without it the dialog says "the card on file".
  let card: { brand: string; last4: string } | null = null;
  try {
    const page = paddle.transactions.list({ subscriptionId: [state.sub.paddle_subscription_id], status: ["completed"], perPage: 5 });
    for await (const txn of page) {
      const method = [...(txn.payments ?? [])]
        .reverse()
        .find((p) => p.status === "captured" && p.methodDetails?.card)?.methodDetails;
      if (method?.card) {
        card = { brand: cardBrandLabel(method.card.type), last4: method.card.last4 };
        break;
      }
    }
  } catch (error) {
    if (!(error instanceof ApiError && error.code === "forbidden")) {
      console.warn(`[billing] card lookup failed: paddle ${paddleErrorCode(error)}`);
    }
  }

  return {
    ok: true,
    plan: allowed.plan,
    upgrade: isUpgrade(state.current, allowed.plan),
    chargeNow: immediate && Number(immediate) > 0 ? formatPaddleAmount(immediate, currency) : null,
    creditNext:
      summary?.action === "credit" && Number(summary.amount) > 0 ? formatPaddleAmount(summary.amount, summary.currencyCode) : null,
    nextAmount: next ? formatPaddleAmount(next.details.totals.grandTotal, currency) : null,
    nextDate: next?.billingPeriod.startsAt ?? preview.nextBilledAt ?? null,
    card,
  };
}

const ChangePlanInput = z.object({
  priceId: z.string().min(1).max(100),
  password: z.string().min(1).max(200),
});

export type ChangePlanResult =
  | { ok: true; plan: PaidPlanId }
  | (Failure & { code?: "password" | "rate_limited" | "payment" | "busy" });

/**
 * Moves an existing subscription to another price, charging the saved
 * payment method for upgrades. Security checks, in order:
 * 1. a signed-in user (verified JWT) and billing configured;
 * 2. at most 6 attempts per user per 15 minutes;
 * 3. the price is one of the three configured prices;
 * 4. the user's password, re-checked on the server;
 * 5. one change at a time per user;
 * 6. Paddle charges before changing anything: on_payment_failure
 *    "prevent_change" leaves the subscription as it was if the bank declines
 *    or asks for verification.
 * The plan itself still changes only via the verified webhook.
 */
export async function changePlan(input: unknown): Promise<ChangePlanResult> {
  const config = getBillingConfig();
  if (!config) return NOT_AVAILABLE;
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

  if (!changeAttempts.take(user.id)) {
    const minutes = Math.ceil(changeAttempts.retryAfterSeconds(user.id) / 60);
    console.warn("[billing] plan change rate limited");
    return { ok: false, code: "rate_limited", message: `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` };
  }

  const parsed = ChangePlanInput.safeParse(input);
  const allowed = parsed.success ? resolveAllowedPrice(parsed.data.priceId, config.prices) : null;
  if (!parsed.success || !allowed) {
    console.warn("[billing] plan change rejected: invalid input or price not allowed");
    return INVALID_PLAN;
  }

  if (!(await verifyPassword(user.id, user.email, parsed.data.password))) {
    console.warn("[billing] plan change rejected: password check failed");
    return { ok: false, code: "password", message: "That password isn't right. Nothing was charged." };
  }

  if (!changeLock.acquire(user.id)) {
    return { ok: false, code: "busy", message: "A plan change is already in progress. Wait for it to finish." };
  }
  try {
    const state = await changeableSubscription(user.id, allowed.plan);
    if (!state.ok) return state;
    try {
      await getPaddle(config).subscriptions.update(state.sub.paddle_subscription_id, {
        items: [{ priceId: allowed.priceId, quantity: 1 }],
        prorationBillingMode: prorationFor(state.current, allowed.plan),
        onPaymentFailure: "prevent_change",
      });
    } catch (error) {
      const code = paddleErrorCode(error);
      console.error(`[billing] plan change failed: paddle ${code}`);
      if (/payment|declin|card|authenticat|3ds|verif/i.test(code)) {
        return {
          ok: false,
          code: "payment",
          message: "Your bank declined the charge or asked to verify it, so your plan wasn't changed. Use a different card, then try again.",
        };
      }
      return { ok: false, message: "Paddle couldn't change your plan right now. Nothing was charged. Try again in a few minutes." };
    }
    changeAttempts.reset(user.id);
    console.info(`[billing] plan change accepted from=${state.current} to=${allowed.plan}`);
    return { ok: true, plan: allowed.plan };
  } finally {
    changeLock.release(user.id);
  }
}

export type PortalState = { error: string | null };

async function portalRedirect(target: "overview" | "payment_method"): Promise<PortalState> {
  const config = getBillingConfig();
  if (!config) return { error: NOT_AVAILABLE.message };
  const user = await getAuthUser();
  if (!user) return { error: SIGNED_OUT.message };

  let url: string;
  try {
    const sub = await loadSubscription(user.id);
    if (!sub) return { error: "There's no billing account yet. It's created with your first subscription." };
    const session = await getPaddle(config).customerPortalSessions.create(sub.paddle_customer_id, [sub.paddle_subscription_id]);
    const forSub = session.urls.subscriptions.find((u) => u.id === sub.paddle_subscription_id);
    url = target === "payment_method" && forSub ? forSub.updateSubscriptionPaymentMethod : session.urls.general.overview;
  } catch (error) {
    console.error(
      `[billing] portal session failed: ${error instanceof ApiError ? `paddle ${paddleErrorCode(error)}` : error instanceof Error ? error.message : "unknown"}`
    );
    return { error: "We couldn't open the billing portal. Try again in a minute." };
  }
  // Paddle's portal links carry a short-lived token: never stored, only followed.
  redirect(url);
}

/** Opens Paddle's customer portal (invoices, payment method, cancel) for the signed-in user. */
export async function openBillingPortal(): Promise<PortalState> {
  return portalRedirect("overview");
}

/** Opens Paddle's page for changing the card on the signed-in user's subscription. */
export async function openPaymentMethodUpdate(): Promise<PortalState> {
  return portalRedirect("payment_method");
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
