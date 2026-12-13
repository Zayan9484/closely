"use server";

import { redirect } from "next/navigation";
import { ApiError } from "@paddle/paddle-node-sdk";
import { z } from "zod";

import { getAuthUser } from "@/lib/auth";
import {
  blocksNewCheckout,
  isSubscriptionStatus,
  isUpgrade,
  planForPriceId,
  prorationFor,
  resolveAllowedPrice,
  type BillingConfig,
  type PaidPlanId,
} from "@/lib/billing/config";
import { cardBrandLabel, createAttemptLimiter, createInFlightLock, formatPaddleAmount } from "@/lib/billing/guard";
import { signCheckoutLink, type CheckoutLink } from "@/lib/billing/link";
import { verifyPassword } from "@/lib/billing/reauth";
import { getBillingConfig, getPaddle } from "@/lib/billing/server";
import { getPlan, type PlanId } from "@/lib/plans";
import { isPreviewMode } from "@/lib/preview";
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

/**
 * The verified user and the billing config, in that order: a signed-out
 * caller learns nothing, not even whether billing is configured.
 */
async function signedInWithBilling(): Promise<{ ok: true; user: { id: string; email: string }; config: BillingConfig } | Failure> {
  if (isPreviewMode()) return NOT_AVAILABLE;
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;
  const config = getBillingConfig();
  if (!config) return NOT_AVAILABLE;
  return { ok: true, user, config };
}

function paddleErrorCode(error: unknown): string {
  if (error instanceof ApiError) return error.code ?? "api_error";
  return error instanceof Error ? error.name : "unknown";
}

export type CheckoutStart =
  | { ok: true; priceId: string; plan: PaidPlanId; email: string; customData: CheckoutLink }
  | Failure;

/**
 * Validates the user and the price before the client opens Paddle's overlay
 * checkout. The price must be one of the three configured monthly prices.
 * The card itself is entered in Paddle's checkout, which runs the bank's
 * 3-D Secure check when the card requires it.
 */
export async function startCheckout(priceId: unknown): Promise<CheckoutStart> {
  const session = await signedInWithBilling();
  if (!session.ok) return session;
  const { user, config } = session;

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

  // Signed here so the webhook can trust which account this checkout is for.
  return {
    ok: true,
    priceId: allowed.priceId,
    plan: allowed.plan,
    email: user.email,
    customData: signCheckoutLink(user.id, config.webhookSecret),
  };
}

/** Password tries and plan changes per user: 6 per 15 minutes (per server instance). */
const changeAttempts = createAttemptLimiter({ max: 6, windowMs: 15 * 60 * 1000 });
/** One plan change at a time per user. */
const changeLock = createInFlightLock();
/** Each preview costs Paddle API calls shared by everyone: 20 per user per 15 minutes. */
const previewAttempts = createAttemptLimiter({ max: 20, windowMs: 15 * 60 * 1000 });

type Changeable = { ok: true; sub: SubscriptionRow; current: PaidPlanId };

/**
 * The user's subscription if it can be changed, or the reason it can't. The
 * current plan comes from Paddle, not our row: while a change waits for its
 * webhook the row is behind, and proration must use what Paddle bills now.
 */
async function changeableSubscription(config: BillingConfig, userId: string, target: PaidPlanId): Promise<Changeable | Failure> {
  let sub: SubscriptionRow | null;
  try {
    sub = await loadSubscription(userId);
  } catch (error) {
    console.error(`[billing] plan change failed: ${error instanceof Error ? error.message : "unknown"}`);
    return { ok: false, message: "We couldn't load your subscription. Try again." };
  }
  if (!sub) return { ok: false, message: "You don't have an active subscription to change. Choose a plan to subscribe." };

  let live;
  try {
    live = await getPaddle(config).subscriptions.get(sub.paddle_subscription_id);
  } catch (error) {
    console.error(`[billing] plan change failed: paddle ${paddleErrorCode(error)}`);
    return { ok: false, message: "We couldn't reach Paddle to check your subscription. Try again in a minute." };
  }
  if (live.status === "past_due") {
    return { ok: false, message: "Your last payment didn't go through. Update your payment method in Manage billing first." };
  }
  if (live.status !== "active" && live.status !== "trialing") {
    return { ok: false, message: "You don't have an active subscription to change. Choose a plan to subscribe." };
  }
  if (live.scheduledChange) {
    return { ok: false, message: "Your subscription has a scheduled change (such as a cancellation). Manage it in Manage billing first." };
  }
  const current = planForPriceId(live.items.find((i) => i.status !== "inactive")?.price?.id, config.prices);
  if (!current) return { ok: false, message: "Your subscription is on a price this page can't change. Contact support." };
  if (current === target) return { ok: false, message: `You're already on ${getPlan(target).name}.` };
  return { ok: true, sub, current };
}

type Quote = {
  /** Exactly what Paddle will charge now, as "USD:4997" (currency and smallest unit); null when nothing. */
  chargeKey: string | null;
  chargeNow: string | null;
  creditNext: string | null;
  nextAmount: string | null;
  nextDate: string | null;
};

/** Paddle's price for a change, from its preview endpoint. Nothing is charged. */
async function quoteChange(config: BillingConfig, state: Changeable, priceId: string, target: PaidPlanId): Promise<Quote> {
  const preview = await getPaddle(config).subscriptions.previewUpdate(state.sub.paddle_subscription_id, {
    items: [{ priceId, quantity: 1 }],
    prorationBillingMode: prorationFor(state.current, target),
  });
  const currency = preview.currencyCode;
  const immediate = preview.immediateTransaction?.details.totals.grandTotal ?? null;
  const summary = preview.updateSummary?.result ?? null;
  const next = preview.nextTransaction;
  const charging = immediate !== null && /^\d+$/.test(immediate) && Number(immediate) > 0;
  const chargeNow = charging ? formatPaddleAmount(immediate, currency) : null;
  // Never show "Nothing" for a charge we couldn't format: refuse instead.
  if (charging && !chargeNow) throw new Error("unformattable charge");
  return {
    chargeKey: charging ? `${currency}:${immediate}` : null,
    chargeNow,
    creditNext:
      summary?.action === "credit" && Number(summary.amount) > 0 ? formatPaddleAmount(summary.amount, summary.currencyCode) : null,
    nextAmount: next ? formatPaddleAmount(next.details.totals.grandTotal, currency) : null,
    nextDate: next?.billingPeriod.startsAt ?? preview.nextBilledAt ?? null,
  };
}

/**
 * The card Paddle will charge: the card on the most recent successful
 * payment, by the payment's own time. A card change is an "authorized"
 * zero-amount payment, possibly on an older transaction, so both statuses
 * count and the order is by payment, not transaction. Needs the API key's
 * transaction.read permission; null without it.
 */
async function cardOnFile(config: BillingConfig, subscriptionId: string): Promise<{ brand: string; last4: string } | null> {
  try {
    const page = getPaddle(config).transactions.list({ subscriptionId: [subscriptionId], orderBy: "updated_at[DESC]", perPage: 10 });
    let latest: { at: number; brand: string; last4: string } | null = null;
    let seen = 0;
    for await (const txn of page) {
      for (const p of txn.payments ?? []) {
        const card = p.methodDetails?.card;
        if (!card || (p.status !== "captured" && p.status !== "authorized")) continue;
        const at = Date.parse(p.capturedAt ?? p.createdAt);
        if (!latest || at > latest.at) latest = { at, brand: cardBrandLabel(card.type), last4: card.last4 };
      }
      if (++seen >= 10) break; // one page at most
    }
    return latest ? { brand: latest.brand, last4: latest.last4 } : null;
  } catch (error) {
    if (!(error instanceof ApiError && error.code === "forbidden")) {
      console.warn(`[billing] card lookup failed: paddle ${paddleErrorCode(error)}`);
    }
    return null;
  }
}

export type PlanChangePreview =
  | {
      ok: true;
      plan: PaidPlanId;
      upgrade: boolean;
      /** Charged to the saved payment method right away, e.g. "$29.99"; null when nothing is charged now. */
      chargeNow: string | null;
      /** The same amount in Paddle's raw form, sent back with the confirmation ("USD:2999"). */
      chargeKey: string | null;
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
  const session = await signedInWithBilling();
  if (!session.ok) return session;
  const { user, config } = session;
  if (!previewAttempts.take(user.id)) return { ok: false, message: "Too many requests. Try again in a few minutes." };
  const allowed = resolveAllowedPrice(priceId, config.prices);
  if (!allowed) return INVALID_PLAN;
  const state = await changeableSubscription(config, user.id, allowed.plan);
  if (!state.ok) return state;

  let quote: Quote;
  try {
    quote = await quoteChange(config, state, allowed.priceId, allowed.plan);
  } catch (error) {
    console.error(`[billing] plan change preview failed: paddle ${paddleErrorCode(error)}`);
    return { ok: false, message: "We couldn't get the price for this change from Paddle. Try again in a minute." };
  }
  return {
    ok: true,
    plan: allowed.plan,
    upgrade: isUpgrade(state.current, allowed.plan),
    ...quote,
    card: await cardOnFile(config, state.sub.paddle_subscription_id),
  };
}

const ChangePlanInput = z.object({
  priceId: z.string().min(1).max(100),
  password: z.string().min(1).max(200),
  /** The charge the user confirmed, as the preview's chargeKey (null = nothing charged now). */
  expectedCharge: z.string().max(40).nullable(),
});

export type ChangePlanResult =
  | { ok: true; plan: PaidPlanId }
  | (Failure & { code?: "password" | "rate_limited" | "payment" | "busy" | "price_changed" | "unknown" });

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
  const session = await signedInWithBilling();
  if (!session.ok) return session;
  const { user, config } = session;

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
    const state = await changeableSubscription(config, user.id, allowed.plan);
    if (!state.ok) return state;

    // Charge only the amount the user saw: price it again and compare.
    let quote: Quote;
    try {
      quote = await quoteChange(config, state, allowed.priceId, allowed.plan);
    } catch (error) {
      console.error(`[billing] plan change failed at preview: paddle ${paddleErrorCode(error)}`);
      return { ok: false, message: "We couldn't get the price for this change from Paddle. Nothing was charged. Try again." };
    }
    if (quote.chargeKey !== parsed.data.expectedCharge) {
      console.warn("[billing] plan change stopped: amount differs from the confirmed preview");
      changeAttempts.giveBack(user.id); // not the user's mistake
      return { ok: false, code: "price_changed", message: "The amount for this change has changed. Review the new amount, then confirm again. Nothing was charged." };
    }

    try {
      await getPaddle(config).subscriptions.update(state.sub.paddle_subscription_id, {
        items: [{ priceId: allowed.priceId, quantity: 1 }],
        prorationBillingMode: prorationFor(state.current, allowed.plan),
        onPaymentFailure: "prevent_change",
      });
    } catch (error) {
      const code = paddleErrorCode(error);
      console.error(`[billing] plan change failed: paddle ${code}`);
      // 4xx means Paddle refused it. Timeouts (408, 499), 5xx and network errors may have gone through.
      const status = error instanceof ApiError ? error.status : null;
      const definite = status !== null && status >= 400 && status < 500 && status !== 408 && status !== 499;
      if (!definite) {
        // Timeout, 5xx or network: Paddle may have applied it. Don't claim either way.
        return {
          ok: false,
          code: "unknown",
          message: "We couldn't confirm the result with Paddle. We'll keep checking; your plan updates here if the change went through.",
        };
      }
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
  const session = await signedInWithBilling();
  if (!session.ok) return { error: session.message };
  const { user, config } = session;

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
  const session = await signedInWithBilling();
  if (!session.ok) return null;
  const { user } = session;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("plan").eq("id", user.id).maybeSingle();
  const plan = data?.plan as PlanId | undefined;
  return { plan: plan && (PAID_PLANS.has(plan) || plan === "free") ? plan : "free" };
}
