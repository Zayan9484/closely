import assert from "node:assert/strict";
import { test } from "node:test";

import { cardBrandLabel, createAttemptLimiter, createInFlightLock, formatPaddleAmount } from "@/lib/billing/guard";

test("the attempt limiter allows max attempts per window, per user", () => {
  const limiter = createAttemptLimiter({ max: 3, windowMs: 60_000 });
  const t0 = 1_000_000;
  assert.equal(limiter.take("a", t0), true);
  assert.equal(limiter.take("a", t0 + 1), true);
  assert.equal(limiter.take("a", t0 + 2), true);
  assert.equal(limiter.take("a", t0 + 3), false, "4th attempt in the window is refused");
  assert.equal(limiter.take("b", t0 + 3), true, "other users are unaffected");
  assert.equal(limiter.retryAfterSeconds("a", t0 + 3), 60);
  assert.equal(limiter.take("a", t0 + 60_001), true, "allowed again once the oldest attempt expires");
});

test("refused attempts don't extend the lockout", () => {
  const limiter = createAttemptLimiter({ max: 2, windowMs: 10_000 });
  limiter.take("a", 0);
  limiter.take("a", 1);
  for (let t = 2; t < 9_000; t += 1_000) assert.equal(limiter.take("a", t), false);
  assert.equal(limiter.take("a", 10_001), true);
});

test("reset clears a user's attempts (after a successful change)", () => {
  const limiter = createAttemptLimiter({ max: 1, windowMs: 60_000 });
  limiter.take("a", 0);
  assert.equal(limiter.take("a", 1), false);
  limiter.reset("a");
  assert.equal(limiter.take("a", 2), true);
});

test("giveBack returns an attempt that wasn't the user's fault", () => {
  const limiter = createAttemptLimiter({ max: 1, windowMs: 60_000 });
  limiter.take("a", 0);
  limiter.giveBack("a");
  assert.equal(limiter.take("a", 1), true);
});

test("the in-flight lock lets one change run at a time per user", () => {
  const lock = createInFlightLock();
  assert.equal(lock.acquire("a"), true);
  assert.equal(lock.acquire("a"), false, "a double click can't start a second charge");
  assert.equal(lock.acquire("b"), true);
  lock.release("a");
  assert.equal(lock.acquire("a"), true);
});

test("Paddle amounts (smallest unit) are formatted for display", () => {
  assert.equal(formatPaddleAmount("2999", "USD"), "$29.99");
  assert.equal(formatPaddleAmount("4900", "USD"), "$49.00");
  assert.equal(formatPaddleAmount("0", "USD"), "$0.00");
  assert.equal(formatPaddleAmount("1500", "JPY"), "¥1,500", "zero-decimal currencies aren't divided");
  assert.equal(formatPaddleAmount("12.5", "USD"), null);
  assert.equal(formatPaddleAmount(null, "USD"), null);
  assert.equal(formatPaddleAmount("100", "NOT_A_CURRENCY"), null);
});

test("card brands read naturally", () => {
  assert.equal(cardBrandLabel("visa"), "Visa");
  assert.equal(cardBrandLabel("american_express"), "American Express");
  assert.equal(cardBrandLabel(null), "Card");
});
