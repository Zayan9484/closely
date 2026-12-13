import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";

import {
  missingBillingEnv,
  planForPriceId,
  planForStatus,
  prorationFor,
  readBillingConfig,
  resolveAllowedPrice,
} from "@/lib/billing/config";
import { LINK_MAX_AGE_MS, signCheckoutLink, verifyCheckoutLink } from "@/lib/billing/link";
import { decideApply, processPaddleWebhook, webhookLogLine, type BillingStore, type StoredSubscription } from "@/lib/billing/webhook";
import type { PlanId } from "@/lib/plans";

const SECRET = "pdl_ntfset_test_secret";
const PRICES = { starter: "pri_starter", growth: "pri_growth", business: "pri_business" };
const USER = "6f1d2c3b-4a5e-4f60-8a7b-9c0d1e2f3a4b";
const OTHER_USER = "0a1b2c3d-4e5f-4a6b-8c7d-8e9f0a1b2c3d";

/** Signs like Paddle: h1 = HMAC-SHA256(secret, `${ts}:${body}`). */
function sign(body: string, secret = SECRET, ts = Math.floor(Date.now() / 1000)): string {
  const h1 = createHmac("sha256", secret).update(`${ts}:${body}`).digest("hex");
  return `ts=${ts};h1=${h1}`;
}

function subscriptionEvent({
  eventId = "evt_01",
  type = "subscription.created",
  occurredAt = "2026-12-13T10:00:00.000Z",
  status = "active",
  priceId = PRICES.starter,
  customData = "signed" as Record<string, unknown> | null | "signed",
  subscriptionId = "sub_01",
  scheduledChange = null as null | { action: string; effective_at: string; resume_at: null },
} = {}) {
  return JSON.stringify({
    event_id: eventId,
    event_type: type,
    occurred_at: occurredAt,
    notification_id: "ntf_01",
    data: {
      id: subscriptionId,
      status,
      customer_id: "ctm_01",
      address_id: "add_01",
      business_id: null,
      currency_code: "USD",
      created_at: "2026-12-13T09:59:00.000Z",
      updated_at: occurredAt,
      started_at: "2026-12-13T09:59:00.000Z",
      first_billed_at: "2026-12-13T09:59:00.000Z",
      next_billed_at: "2027-01-13T09:59:00.000Z",
      paused_at: null,
      canceled_at: status === "canceled" ? occurredAt : null,
      discount: null,
      collection_mode: "automatic",
      billing_details: null,
      current_billing_period: { starts_at: "2026-12-13T09:59:00.000Z", ends_at: "2027-01-13T09:59:00.000Z" },
      billing_cycle: { interval: "month", frequency: 1 },
      scheduled_change: scheduledChange,
      items: [
        {
          status: "active",
          quantity: 1,
          recurring: true,
          created_at: "2026-12-13T09:59:00.000Z",
          updated_at: occurredAt,
          previously_billed_at: null,
          next_billed_at: "2027-01-13T09:59:00.000Z",
          trial_dates: null,
          price: {
            id: priceId,
            product_id: "pro_01",
            description: "Monthly",
            type: "standard",
            name: "Monthly",
            billing_cycle: { interval: "month", frequency: 1 },
            trial_period: null,
            tax_mode: "account_setting",
            unit_price: { amount: "1900", currency_code: "USD" },
            unit_price_overrides: [],
            quantity: { minimum: 1, maximum: 1 },
            status: "active",
            custom_data: null,
            import_meta: null,
            created_at: "2026-12-01T00:00:00.000Z",
            updated_at: "2026-12-01T00:00:00.000Z",
          },
          product: null,
        },
      ],
      // Default: the link the server signs at checkout, issued a minute before the event.
      custom_data: customData === "signed" ? signCheckoutLink(USER, SECRET, Date.parse(occurredAt) - 60_000) : customData,
      import_meta: null,
    },
  });
}

function transactionEvent(eventId = "evt_txn") {
  return JSON.stringify({
    event_id: eventId,
    event_type: "transaction.completed",
    occurred_at: "2026-12-13T10:00:00.000Z",
    notification_id: "ntf_02",
    data: { id: "txn_01", status: "completed", custom_data: { user_id: USER }, items: [], details: null, payments: [] },
  });
}

class FakeStore implements BillingStore {
  events = new Map<string, string>();
  users = new Set<string>([USER]);
  subs = new Map<string, StoredSubscription>();
  plans = new Map<string, PlanId>([[USER, "free"]]);
  writes = 0;

  async hasEvent(id: string) {
    return this.events.has(id);
  }
  async recordEvent(id: string, type: string) {
    this.events.set(id, type);
  }
  async userExists(id: string) {
    return this.users.has(id);
  }
  async findUserBySubscription(subscriptionId: string) {
    for (const s of this.subs.values()) if (s.paddle_subscription_id === subscriptionId) return s.user_id;
    return null;
  }
  async getSubscription(userId: string) {
    return this.subs.get(userId) ?? null;
  }
  /** Same rules as the Postgres function apply_paddle_subscription. */
  async applySubscription(row: StoredSubscription, profilePlan: PlanId) {
    const result = decideApply(this.subs.get(row.user_id) ?? null, row);
    if (result !== "applied") return result;
    this.writes++;
    this.subs.set(row.user_id, row);
    this.plans.set(row.user_id, profilePlan);
    return result;
  }
}

async function deliver(store: FakeStore, body: string, signature: string | null = sign(body)) {
  return processPaddleWebhook({ rawBody: body, signature, secret: SECRET, prices: PRICES, store });
}

// --- Signature ---------------------------------------------------------------

test("a forged signature is rejected with 401 and changes nothing", async () => {
  const store = new FakeStore();
  const body = subscriptionEvent();
  const forged = await deliver(store, body, sign(body, "pdl_ntfset_wrong_secret"));
  assert.equal(forged.status, 401);
  assert.equal(forged.result, "invalid_signature");
  assert.equal(store.writes, 0);
  assert.equal(store.events.size, 0);
  assert.equal(store.plans.get(USER), "free");
});

test("missing, malformed, stale or tampered signatures are rejected", async () => {
  const store = new FakeStore();
  const body = subscriptionEvent();
  assert.equal((await deliver(store, body, null)).status, 401);
  assert.equal((await deliver(store, body, "garbage")).status, 401);
  assert.equal((await deliver(store, body, "ts=123")).status, 401);
  // Valid HMAC but 10 minutes old: replay protection.
  assert.equal((await deliver(store, body, sign(body, SECRET, Math.floor(Date.now() / 1000) - 600))).status, 401);
  // Signature over a different body (tampered plan).
  const tampered = subscriptionEvent({ priceId: PRICES.business });
  assert.equal((await deliver(store, tampered, sign(body))).status, 401);
  assert.equal(store.writes, 0);
});

test("a valid signature applies the event", async () => {
  const store = new FakeStore();
  const outcome = await deliver(store, subscriptionEvent());
  assert.equal(outcome.status, 200);
  assert.equal(outcome.result, "applied");
  assert.equal(store.plans.get(USER), "starter");
  const sub = store.subs.get(USER)!;
  assert.equal(sub.paddle_subscription_id, "sub_01");
  assert.equal(sub.paddle_customer_id, "ctm_01");
  assert.equal(sub.price_id, PRICES.starter);
  assert.equal(sub.current_period_end, "2027-01-13T09:59:00.000Z");
  assert.equal(sub.cancel_at_period_end, false);
});

// --- Idempotency -------------------------------------------------------------

test("an event delivered twice is applied once", async () => {
  const store = new FakeStore();
  const body = subscriptionEvent({ eventId: "evt_dup" });
  assert.equal((await deliver(store, body)).result, "applied");
  const writes = store.writes;
  const again = await deliver(store, body);
  assert.equal(again.status, 200);
  assert.equal(again.result, "duplicate");
  assert.equal(store.writes, writes);
});

test("an event is recorded only after it was applied, so a failure is retried", async () => {
  const store = new FakeStore();
  store.applySubscription = async () => {
    throw new Error("db down");
  };
  await assert.rejects(deliver(store, subscriptionEvent({ eventId: "evt_retry" })));
  assert.equal(store.events.has("evt_retry"), false);
});

test("the apply rules match the SQL function: stale events and old subscriptions ending", () => {
  const row = (over: Partial<StoredSubscription>): StoredSubscription => ({
    user_id: USER,
    paddle_customer_id: "ctm_01",
    paddle_subscription_id: "sub_01",
    status: "active",
    plan: "growth",
    price_id: PRICES.growth,
    current_period_start: null,
    current_period_end: null,
    cancel_at_period_end: false,
    last_event_at: "2026-12-13T12:00:00.000Z",
    ...over,
  });
  assert.equal(decideApply(null, row({})), "applied");
  assert.equal(decideApply(row({}), row({ last_event_at: "2026-12-13T12:00:01.000Z" })), "applied");
  assert.equal(decideApply(row({}), row({ last_event_at: "2026-12-13T12:00:00.000Z" })), "applied", "same instant is not stale");
  assert.equal(decideApply(row({}), row({ last_event_at: "2026-12-13T11:59:59.000Z" })), "stale_event");
  assert.equal(decideApply(row({}), row({ paddle_subscription_id: "sub_old", status: "canceled" })), "other_subscription");
  assert.equal(decideApply(row({}), row({ paddle_subscription_id: "sub_old", last_event_at: "2026-12-13T11:00:00.000Z" })), "stale_event");
  assert.equal(decideApply(row({}), row({ paddle_subscription_id: "sub_new", last_event_at: "2026-12-13T13:00:00.000Z" })), "applied");
  assert.equal(decideApply(row({ status: "canceled" }), row({ paddle_subscription_id: "sub_new", last_event_at: "2026-12-13T12:05:00.000Z" })), "applied", "a new subscription after a canceled one");
  assert.equal(
    decideApply(row({ status: "canceled" }), row({ paddle_subscription_id: "sub_old", status: "active", last_event_at: "2026-12-13T09:00:00.000Z" })),
    "stale_event",
    "a late retry of an older subscription can't restore a paid plan over a newer canceled row"
  );
});

test("an older event never overwrites a newer one (out-of-order delivery)", async () => {
  const store = new FakeStore();
  await deliver(store, subscriptionEvent({ eventId: "evt_new", type: "subscription.updated", priceId: PRICES.growth, occurredAt: "2026-12-13T12:00:00.000Z" }));
  const old = await deliver(store, subscriptionEvent({ eventId: "evt_old", occurredAt: "2026-12-13T10:00:00.000Z" }));
  assert.equal(old.result, "stale_event");
  assert.equal(store.plans.get(USER), "growth");
});

// --- Price → plan ------------------------------------------------------------

test("prices map to plans; unknown prices map to nothing", () => {
  assert.equal(planForPriceId("pri_starter", PRICES), "starter");
  assert.equal(planForPriceId("pri_growth", PRICES), "growth");
  assert.equal(planForPriceId("pri_business", PRICES), "business");
  assert.equal(planForPriceId("pri_other", PRICES), null);
  assert.equal(planForPriceId(null, PRICES), null);
  assert.equal(planForPriceId("", PRICES), null);
});

test("an event for a price that isn't ours changes nothing and returns 200", async () => {
  const store = new FakeStore();
  const outcome = await deliver(store, subscriptionEvent({ priceId: "pri_someone_else" }));
  assert.equal(outcome.status, 200);
  assert.equal(outcome.result, "unknown_price");
  assert.equal(store.plans.get(USER), "free");
});

test("the server action only accepts the three configured price ids", () => {
  assert.deepEqual(resolveAllowedPrice("pri_growth", PRICES), { priceId: "pri_growth", plan: "growth" });
  for (const bad of ["pri_cheap", "", " pri_growth", "PRI_GROWTH", null, undefined, 42, { priceId: "pri_growth" }, ["pri_growth"], "x".repeat(500)]) {
    assert.equal(resolveAllowedPrice(bad, PRICES), null, `should reject ${JSON.stringify(bad)}`);
  }
});

// --- Status → plan -----------------------------------------------------------

test("status rules: active/trialing/past_due keep the plan, paused/canceled are free", () => {
  assert.equal(planForStatus("active", "growth"), "growth");
  assert.equal(planForStatus("trialing", "growth"), "growth");
  assert.equal(planForStatus("past_due", "growth"), "growth");
  assert.equal(planForStatus("paused", "growth"), "free");
  assert.equal(planForStatus("canceled", "growth"), "free");
});

test("lifecycle: created → upgraded → past due (grace) → canceled", async () => {
  const store = new FakeStore();
  const at = (m: number) => `2026-12-13T10:${String(m).padStart(2, "0")}:00.000Z`;
  await deliver(store, subscriptionEvent({ eventId: "e1", occurredAt: at(0) }));
  assert.equal(store.plans.get(USER), "starter");
  await deliver(store, subscriptionEvent({ eventId: "e2", type: "subscription.updated", priceId: PRICES.growth, occurredAt: at(1) }));
  assert.equal(store.plans.get(USER), "growth");
  await deliver(store, subscriptionEvent({ eventId: "e3", type: "subscription.updated", status: "past_due", priceId: PRICES.growth, occurredAt: at(2) }));
  assert.equal(store.plans.get(USER), "growth", "past_due keeps the paid plan");
  await deliver(
    store,
    subscriptionEvent({
      eventId: "e4",
      type: "subscription.updated",
      priceId: PRICES.growth,
      occurredAt: at(3),
      scheduledChange: { action: "cancel", effective_at: "2027-01-13T09:59:00.000Z", resume_at: null },
    })
  );
  assert.equal(store.subs.get(USER)!.cancel_at_period_end, true);
  assert.equal(store.plans.get(USER), "growth", "a scheduled cancel keeps the plan until the period ends");
  await deliver(store, subscriptionEvent({ eventId: "e5", type: "subscription.canceled", status: "canceled", priceId: PRICES.growth, occurredAt: at(4) }));
  assert.equal(store.plans.get(USER), "free");
  assert.equal(store.subs.get(USER)!.status, "canceled");
});

test("subscription.paused sets the plan to free", async () => {
  const store = new FakeStore();
  await deliver(store, subscriptionEvent({ eventId: "p1" }));
  const outcome = await deliver(store, subscriptionEvent({ eventId: "p2", type: "subscription.paused", status: "paused", occurredAt: "2026-12-13T11:00:00.000Z" }));
  assert.equal(outcome.plan, "free");
  assert.equal(store.plans.get(USER), "free");
});

test("transaction.completed is recorded without changing the plan", async () => {
  const store = new FakeStore();
  const outcome = await deliver(store, transactionEvent());
  assert.equal(outcome.status, 200);
  assert.equal(outcome.result, "recorded");
  assert.equal(store.events.get("evt_txn"), "transaction.completed");
  assert.equal(store.plans.get(USER), "free");
  assert.equal(store.writes, 0);
});

test("an old subscription ending doesn't downgrade a user with another live one", async () => {
  const store = new FakeStore();
  await deliver(store, subscriptionEvent({ eventId: "s1", subscriptionId: "sub_new", priceId: PRICES.business }));
  const outcome = await deliver(store, subscriptionEvent({ eventId: "s2", type: "subscription.canceled", status: "canceled", subscriptionId: "sub_old" }));
  assert.equal(outcome.result, "other_subscription");
  assert.equal(store.plans.get(USER), "business");
});

// --- Unknown user ------------------------------------------------------------

test("missing custom_data on a new subscription: warn, 200, no change", async () => {
  const store = new FakeStore();
  const outcome = await deliver(store, subscriptionEvent({ customData: null }));
  assert.equal(outcome.status, 200);
  assert.equal(outcome.result, "unverified_link");
  assert.equal(store.writes, 0);
  assert.equal(store.events.has("evt_01"), false, "not recorded: once fixed, it can be replayed from Paddle");
});

test("a correctly signed link for a user who doesn't exist: warn, 200, no change", async () => {
  const store = new FakeStore();
  const link = signCheckoutLink(OTHER_USER, SECRET, Date.parse("2026-12-13T09:59:00.000Z"));
  const outcome = await deliver(store, subscriptionEvent({ eventId: "u1", customData: link }));
  assert.equal(outcome.result, "unknown_user");
  assert.equal(store.writes, 0);
});

test("a buyer can't attach a subscription to another account by editing custom_data", async () => {
  const store = new FakeStore();
  store.users.add(OTHER_USER);
  store.plans.set(OTHER_USER, "free");
  // Unsigned user_id, as anyone could pass to Paddle.Checkout.open in the browser.
  const spoofed = await deliver(store, subscriptionEvent({ eventId: "x1", customData: { user_id: OTHER_USER } }));
  assert.equal(spoofed.result, "unverified_link");
  // A real signed link for the attacker with the victim's id swapped in.
  const mine = signCheckoutLink(USER, SECRET, Date.parse("2026-12-13T09:59:00.000Z"));
  const swapped = await deliver(store, subscriptionEvent({ eventId: "x2", customData: { ...mine, user_id: OTHER_USER } }));
  assert.equal(swapped.result, "unverified_link");
  // Signed with a different secret.
  const forged = signCheckoutLink(OTHER_USER, "pdl_ntfset_attacker", Date.parse("2026-12-13T09:59:00.000Z"));
  assert.equal((await deliver(store, subscriptionEvent({ eventId: "x3", customData: forged }))).result, "unverified_link");
  // Injection-looking ids are rejected outright.
  assert.equal((await deliver(store, subscriptionEvent({ eventId: "x4", customData: { user_id: "'; drop table profiles; --" } }))).result, "unverified_link");
  assert.equal(store.writes, 0);
  assert.equal(store.plans.get(OTHER_USER), "free");
});

test("checkout links expire after a day and can't be dated in the future", () => {
  const event = Date.parse("2026-12-13T10:00:00.000Z");
  const fresh = signCheckoutLink(USER, SECRET, event - 60_000);
  assert.equal(verifyCheckoutLink(fresh, SECRET, event), USER);
  const old = signCheckoutLink(USER, SECRET, event - LINK_MAX_AGE_MS - 60_000);
  assert.equal(verifyCheckoutLink(old, SECRET, event), null);
  const future = signCheckoutLink(USER, SECRET, event + 60 * 60_000);
  assert.equal(verifyCheckoutLink(future, SECRET, event), null);
  assert.equal(verifyCheckoutLink({ ...fresh, link_issued_at: fresh.link_issued_at + 1 }, SECRET, event), null, "tampered timestamp");
  assert.equal(verifyCheckoutLink(fresh, "", event), null);
});

test("without custom_data, a subscription we already know still links to its user", async () => {
  const store = new FakeStore();
  await deliver(store, subscriptionEvent({ eventId: "k1" }));
  const outcome = await deliver(
    store,
    subscriptionEvent({ eventId: "k2", type: "subscription.canceled", status: "canceled", customData: null, occurredAt: "2026-12-13T11:00:00.000Z" })
  );
  assert.equal(outcome.result, "applied");
  assert.equal(store.plans.get(USER), "free");
});

test("a known subscription links by its Paddle id, whatever custom_data says", async () => {
  const store = new FakeStore();
  await deliver(store, subscriptionEvent({ eventId: "sim1", priceId: PRICES.growth }));
  const outcome = await deliver(
    store,
    subscriptionEvent({
      eventId: "sim2",
      type: "subscription.canceled",
      status: "canceled",
      customData: { user_id: OTHER_USER },
      priceId: "pri_sample",
      occurredAt: "2026-12-13T11:00:00.000Z",
    })
  );
  assert.equal(outcome.result, "applied");
  assert.equal(store.plans.get(USER), "free");
  assert.equal(store.subs.get(USER)!.plan, "growth");
});

// --- Config, proration, logging -----------------------------------------------

test("billing is off unless every variable is set and both environments match", () => {
  const env = {
    PADDLE_ENVIRONMENT: "sandbox",
    PADDLE_API_KEY: "key",
    PADDLE_WEBHOOK_SECRET: "secret",
    NEXT_PUBLIC_PADDLE_CLIENT_TOKEN: "test_token",
    NEXT_PUBLIC_PADDLE_ENVIRONMENT: "sandbox",
    PADDLE_PRICE_STARTER: "pri_a",
    PADDLE_PRICE_GROWTH: "pri_b",
    PADDLE_PRICE_BUSINESS: "pri_c",
  };
  assert.ok(readBillingConfig(env));
  assert.deepEqual(missingBillingEnv(env), []);
  assert.equal(readBillingConfig({ ...env, PADDLE_API_KEY: "" }), null);
  assert.deepEqual(missingBillingEnv({ ...env, PADDLE_API_KEY: "" }), ["PADDLE_API_KEY"]);
  assert.equal(readBillingConfig({ ...env, NEXT_PUBLIC_PADDLE_ENVIRONMENT: "production" }), null);
  assert.equal(readBillingConfig({ ...env, PADDLE_ENVIRONMENT: "live" }), null);
  assert.equal(readBillingConfig({ ...env, PADDLE_PRICE_GROWTH: "pri_a" }), null, "duplicate prices are ambiguous");
  assert.equal(readBillingConfig({}), null);
});

test("upgrades are prorated now; downgrades bill from the next period", () => {
  assert.equal(prorationFor("starter", "growth"), "prorated_immediately");
  assert.equal(prorationFor("growth", "business"), "prorated_immediately");
  assert.equal(prorationFor("business", "starter"), "prorated_next_billing_period");
});

test("the log line has no payload or customer data", async () => {
  const store = new FakeStore();
  const outcome = await deliver(store, subscriptionEvent());
  const line = webhookLogLine(outcome);
  assert.equal(line, "[paddle] event=subscription.created id=evt_01 result=applied status=active plan=starter");
  assert.ok(!line.includes(USER) && !line.includes("ctm_01"));
});
