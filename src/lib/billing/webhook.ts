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
 * - Unknown users, unknown prices and events we don't act on return 200 with
 *   a sanitized warning, so Paddle doesn't retry them forever.
 */

import { NodeRuntime, Webhooks, type EventEntity, type SubscriptionNotification } from "@paddle/paddle-node-sdk";

import {
  blocksNewCheckout,
  isSubscriptionStatus,
  planForPriceId,
  planForStatus,
  type PaidPlanId,
  type SubscriptionStatus,
} from "@/lib/billing/config";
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

export interface BillingStore {
  hasEvent(eventId: string): Promise<boolean>;
  recordEvent(eventId: string, eventType: string): Promise<void>;
  userExists(userId: string): Promise<boolean>;
  findUserBySubscription(subscriptionId: string): Promise<string | null>;
  getSubscription(userId: string): Promise<StoredSubscription | null>;
  saveSubscription(row: StoredSubscription): Promise<void>;
  setPlan(userId: string, plan: PlanId): Promise<void>;
}

export type WebhookResult =
  | "invalid_signature"
  | "invalid_payload"
  | "duplicate"
  | "applied"
  | "recorded"
  | "ignored"
  | "unknown_user"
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

/** Events recorded for idempotency and audit, with no plan change. */
const RECORD_ONLY_EVENTS = new Set(["transaction.completed"]);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

function userIdFrom(customData: unknown): string | null {
  if (!customData || typeof customData !== "object") return null;
  const value = (customData as Record<string, unknown>).user_id;
  return typeof value === "string" && UUID.test(value) ? value.toLowerCase() : null;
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
  store: BillingStore
): Promise<Omit<WebhookOutcome, "status" | "eventId" | "eventType">> {
  const sub = event.data as SubscriptionNotification;
  if (!sub || typeof sub.id !== "string" || !isSubscriptionStatus(sub.status)) return { result: "ignored" };

  // Link to our user: custom_data.user_id (set at checkout, copied to the
  // subscription by Paddle), else the subscription we already stored.
  let userId = userIdFrom(sub.customData);
  if (userId && !(await store.userExists(userId))) userId = null;
  if (!userId) userId = await store.findUserBySubscription(sub.id);
  if (!userId) return { result: "unknown_user" };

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
  if (!plan || !priceId) return { result: "unknown_price" };

  if (existing) {
    const sameSubscription = existing.paddle_subscription_id === sub.id;
    // Paddle doesn't guarantee order: never let an older event overwrite a newer one.
    if (sameSubscription && existing.last_event_at && Date.parse(event.occurredAt) < Date.parse(existing.last_event_at)) {
      return { result: "stale_event" };
    }
    // An old subscription ending must not downgrade a user who has another live one.
    if (!sameSubscription && blocksNewCheckout(existing.status) && ending) {
      return { result: "other_subscription" };
    }
  }

  await store.saveSubscription({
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
  });

  const effective = planForStatus(sub.status, plan);
  await store.setPlan(userId, effective);
  return { result: "applied", plan: effective, subscriptionStatus: sub.status };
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
    outcome = await applySubscription(event, prices, store);
  } else if (RECORD_ONLY_EVENTS.has(event.eventType)) {
    outcome = { result: "recorded" };
  } else {
    outcome = { result: "ignored" };
  }

  // Recorded after it was applied: if anything above threw, Paddle retries.
  await store.recordEvent(event.eventId, event.eventType);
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
  if (outcome.plan) parts.push(`plan=${outcome.plan}`);
  return parts.join(" ");
}
