/**
 * Paddle webhook processing, independent of Next.js and Supabase so it can be
 * unit-tested: the route passes the raw body, the Paddle-Signature header and
 * a store (Supabase admin client in production, an in-memory fake in tests).
 *
 * Rules:
 * - The signature is verified with the SDK before anything is parsed. A bad
 *   or missing signature is a 401 and changes nothing.
 * - Events already in paddle_events are skipped (idempotency). An event is
 *   recorded only after it was applied, so a failure is retried by Paddle.
 * - A plan changes only here, from a verified event: the client is never
 *   trusted.
 * - A new subscription is linked to a user only through custom_data signed
 *   by the server at checkout (link.ts); known ones by their Paddle id.
 * - Unknown users, unknown prices and events we don't act on return 200 with
 *   a sanitized warning, so Paddle doesn't retry them forever.
 */

import { NodeRuntime, Webhooks, type EventEntity, type SubscriptionNotification } from "@paddle/paddle-node-sdk";

import {
  isSubscriptionStatus,
  planForPriceId,
  planForStatus,
  type PaidPlanId,
  type SubscriptionStatus,
} from "@/lib/billing/config";
import { verifyCheckoutLink } from "@/lib/billing/link";
import type { PlanId } from "@/lib/plans";

export type StoredSubscription = {
  user_id: string;
  paddle_customer_id: string;
  paddle_subscription_id: string;
  status: SubscriptionStatus;
  plan: PaidPlanId;
  price_id: string;
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  last_event_at: string | null;
};

export type ApplyResult = "applied" | "stale_event" | "other_subscription";

export interface BillingStore {
  hasEvent(eventId: string): Promise<boolean>;
  recordEvent(eventId: string, eventType: string): Promise<void>;
  userExists(userId: string): Promise<boolean>;
  findUserBySubscription(subscriptionId: string): Promise<string | null>;
  getSubscription(userId: string): Promise<StoredSubscription | null>;
  /**
   * Atomically (one transaction, one user at a time): decide with
   * decideApply() against the row as it is now, then upsert the
   * subscription and set profiles.plan. In production this is the Postgres
   * function apply_paddle_subscription (migration 0005).
   */
  applySubscription(row: StoredSubscription, profilePlan: PlanId): Promise<ApplyResult>;
}

const LIVE: SubscriptionStatus[] = ["active", "trialing", "past_due", "paused"];

/**
 * Whether an incoming subscription state may replace the stored one. The
 * Postgres function apply_paddle_subscription applies the same rules:
 * - an older event never overwrites a newer one (Paddle doesn't guarantee order);
 * - an old subscription ending must not downgrade a user who has another live one.
 */
export function decideApply(existing: StoredSubscription | null, incoming: StoredSubscription): ApplyResult {
  if (!existing) return "applied";
  const newer = (a: string | null, b: string | null) => !a || !b || Date.parse(b) >= Date.parse(a);
  // Older than what we hold, whichever subscription it's from (e.g. a late
  // retry of a canceled subscription's "created" must not restore a plan).
  if (!newer(existing.last_event_at, incoming.last_event_at)) return "stale_event";
  if (existing.paddle_subscription_id !== incoming.paddle_subscription_id && LIVE.includes(existing.status)) {
    if (incoming.status === "canceled" || incoming.status === "paused") return "other_subscription";
  }
  return "applied";
}

export type WebhookResult =
  | "invalid_signature"
  | "invalid_payload"
  | "duplicate"
  | "applied"
  | "recorded"
  | "ignored"
  | "unknown_user"
  | "unverified_link"
  | "unknown_price"
  | "stale_event"
  | "other_subscription";

export type WebhookOutcome = {
  status: 200 | 400 | 401;
  result: WebhookResult;
  eventId?: string;
  eventType?: string;
  /** The plan profiles.plan was set to, when it was. */
  plan?: PlanId;
  /** Paddle's subscription id, for results that may need linking by hand. */
  subscriptionId?: string;
  subscriptionStatus?: SubscriptionStatus;
};

/** Subscription events that carry the full subscription and go through the same rules. */
const SUBSCRIPTION_EVENTS = new Set([
  "subscription.created",
  "subscription.activated",
  "subscription.updated",
  "subscription.canceled",
  "subscription.paused",
  "subscription.resumed",
  "subscription.past_due",
  "subscription.trialing",
]);

/** Results that may need a fix and a replay from Paddle, so they aren't marked as processed. */
const NOT_RECORDED = new Set<WebhookResult>(["unverified_link", "unknown_user", "unknown_price"]);

/** Events recorded for idempotency and audit, with no plan change. */
const RECORD_ONLY_EVENTS = new Set(["transaction.completed"]);

/** Verifies Paddle-Signature (HMAC-SHA256 over "ts:body", 5s tolerance) with the SDK. */
export async function isValidPaddleSignature(rawBody: string, secret: string, signature: string | null): Promise<boolean> {
  if (!signature || !secret) return false;
  NodeRuntime.initialize();
  try {
    return await new Webhooks().isSignatureValid(rawBody, secret, signature);
  } catch {
    // Malformed header (no ts or h1).
    return false;
  }
}

function parseEvent(rawBody: string): EventEntity | null {
  try {
    const json = JSON.parse(rawBody) as { event_id?: unknown; event_type?: unknown; occurred_at?: unknown; data?: unknown };
    if (typeof json.event_id !== "string" || typeof json.event_type !== "string" || typeof json.data !== "object" || !json.data) {
      return null;
    }
    // Same parser unmarshal() uses after verifying the signature.
    return Webhooks.fromJson(json as Parameters<typeof Webhooks.fromJson>[0]);
  } catch {
    return null;
  }
}

/** The subscription's (single) price: the first active item, else the first item. */
function priceIdOf(sub: SubscriptionNotification): string | null {
  const items = sub.items ?? [];
  const item = items.find((i) => i.status !== "inactive" && i.price?.id) ?? items.find((i) => i.price?.id);
  return item?.price?.id ?? null;
}

async function applySubscription(
  event: EventEntity,
  prices: Record<PaidPlanId, string>,
  linkSecret: string,
  store: BillingStore
): Promise<Omit<WebhookOutcome, "status" | "eventId" | "eventType">> {
  const sub = event.data as SubscriptionNotification;
  if (!sub || typeof sub.id !== "string" || !isSubscriptionStatus(sub.status)) return { result: "ignored" };

  // Link to our user. A subscription we already know is linked by its Paddle
  // id. A new one only through custom_data the server signed at checkout:
  // the browser can't be trusted to name the user (see link.ts).
  let userId = await store.findUserBySubscription(sub.id);
  if (!userId) {
    const linked = verifyCheckoutLink(sub.customData, linkSecret, event.occurredAt);
    if (!linked) return { result: "unverified_link", subscriptionId: sub.id };
    userId = linked;
  }
  if (!(await store.userExists(userId))) return { result: "unknown_user", subscriptionId: sub.id };

  const existing = await store.getSubscription(userId);
  const ending = sub.status === "canceled" || sub.status === "paused";
  let priceId = priceIdOf(sub);
  let plan = planForPriceId(priceId, prices);
  // A subscription that ends keeps the plan we stored for it, even if the
  // event's price isn't one of ours (e.g. an edited simulator payload).
  if (!plan && ending && existing?.paddle_subscription_id === sub.id) {
    priceId = existing.price_id;
    plan = existing.plan;
  }
  if (!plan || !priceId) return { result: "unknown_price", subscriptionId: sub.id };

  const effective = planForStatus(sub.status, plan);
  const result = await store.applySubscription(
    {
      user_id: userId,
      paddle_customer_id: sub.customerId,
      paddle_subscription_id: sub.id,
      status: sub.status,
      plan,
      price_id: priceId,
      current_period_start: sub.currentBillingPeriod?.startsAt ?? null,
      current_period_end: sub.currentBillingPeriod?.endsAt ?? null,
      cancel_at_period_end: sub.scheduledChange?.action === "cancel",
      last_event_at: event.occurredAt,
    },
    effective
  );
  return result === "applied" ? { result, plan: effective, subscriptionStatus: sub.status } : { result };
}

export async function processPaddleWebhook({
  rawBody,
  signature,
  secret,
  prices,
  store,
}: {
  rawBody: string;
  signature: string | null;
  secret: string;
  prices: Record<PaidPlanId, string>;
  store: BillingStore;
}): Promise<WebhookOutcome> {
  if (!(await isValidPaddleSignature(rawBody, secret, signature))) {
    return { status: 401, result: "invalid_signature" };
  }

  const event = parseEvent(rawBody);
  if (!event) return { status: 400, result: "invalid_payload" };
  const base = { eventId: event.eventId, eventType: event.eventType };

  if (await store.hasEvent(event.eventId)) return { status: 200, result: "duplicate", ...base };

  let outcome: Omit<WebhookOutcome, "status" | "eventId" | "eventType">;
  if (SUBSCRIPTION_EVENTS.has(event.eventType)) {
    outcome = await applySubscription(event, prices, secret, store);
  } else if (RECORD_ONLY_EVENTS.has(event.eventType)) {
    outcome = { result: "recorded" };
  } else {
    outcome = { result: "ignored" };
  }

  // Recorded after it was applied: if anything above threw, Paddle retries.
  // Events we couldn't link or price are not recorded: they still get a 200
  // (no endless retries), but once fixed they can be replayed from Paddle
  // instead of coming back as "duplicate".
  if (!NOT_RECORDED.has(outcome.result)) await store.recordEvent(event.eventId, event.eventType);
  return { status: 200, ...base, ...outcome };
}

/** One sanitized log line: no payload, no customer data, no ids beyond Paddle's event id. */
export function webhookLogLine(outcome: WebhookOutcome): string {
  const parts = [
    `[paddle] event=${outcome.eventType ?? "unknown"}`,
    `id=${outcome.eventId ?? "-"}`,
    `result=${outcome.result}`,
  ];
  if (outcome.subscriptionStatus) parts.push(`status=${outcome.subscriptionStatus}`);
  // Paddle's own id (no personal data): lets someone find and link the subscription by hand.
  if (outcome.subscriptionId && /^sub_[a-z0-9]+$/i.test(outcome.subscriptionId)) parts.push(`subscription=${outcome.subscriptionId}`);
  if (outcome.plan) parts.push(`plan=${outcome.plan}`);
  return parts.join(" ");
}
