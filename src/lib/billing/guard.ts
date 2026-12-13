/**
 * Safeguards for billing actions that charge a saved payment method. Pure,
 * unit-tested (scripts/tests/billing-guard.test.ts).
 */

/**
 * Sliding-window attempt limiter, per key (user id). In memory, so it limits
 * per server instance; enough to stop password guessing through the plan
 * change action. Supabase's own sign-in rate limits apply on top.
 */
export function createAttemptLimiter({ max, windowMs }: { max: number; windowMs: number }) {
  const attempts = new Map<string, number[]>();
  return {
    /** Records an attempt. False (and nothing recorded) when the key is over the limit. */
    take(key: string, now = Date.now()): boolean {
      const recent = (attempts.get(key) ?? []).filter((t) => now - t < windowMs);
      if (recent.length >= max) {
        attempts.set(key, recent);
        return false;
      }
      recent.push(now);
      attempts.set(key, recent);
      return true;
    },
    /** Seconds until the oldest attempt in the window expires. */
    retryAfterSeconds(key: string, now = Date.now()): number {
      const recent = (attempts.get(key) ?? []).filter((t) => now - t < windowMs);
      if (recent.length < max) return 0;
      return Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000));
    },
    /** Gives back the most recent attempt (when it failed for a reason that isn't the user's). */
    giveBack(key: string) {
      attempts.get(key)?.pop();
    },
    reset(key: string) {
      attempts.delete(key);
    },
  };
}

/** One request at a time per key: a second click can't start a second charge. */
export function createInFlightLock() {
  const busy = new Set<string>();
  return {
    acquire(key: string): boolean {
      if (busy.has(key)) return false;
      busy.add(key);
      return true;
    },
    release(key: string) {
      busy.delete(key);
    },
  };
}

/**
 * Formats a Paddle amount (a string in the currency's smallest unit, e.g.
 * "2999" = US$29.99) for display.
 */
export function formatPaddleAmount(amount: string | null | undefined, currency: string): string | null {
  if (amount == null || !/^-?\d+$/.test(amount)) return null;
  let format: Intl.NumberFormat;
  try {
    format = new Intl.NumberFormat("en-US", { style: "currency", currency });
  } catch {
    return null;
  }
  const digits = format.resolvedOptions().maximumFractionDigits ?? 2;
  return format.format(Number(amount) / 10 ** digits);
}

/** "visa" → "Visa", "american_express" → "American Express". */
export function cardBrandLabel(type: string | null | undefined): string {
  if (!type) return "Card";
  return type
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
