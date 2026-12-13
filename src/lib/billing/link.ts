/**
 * Signed checkout links. Pure, unit-tested.
 *
 * Paddle.js runs in the browser, so anyone can open a checkout with any
 * customData. Without a signature, a buyer could put another user's id in
 * customData and attach a subscription to that account. The server therefore
 * signs { user_id, issued_at } when it starts a checkout, and the webhook only
 * links a NEW subscription to a user when the signature is valid and at most
 * 30 days old.
 * Subscriptions we already know are linked by their Paddle id instead.
 */

import { createHmac, timingSafeEqual } from "node:crypto";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PURPOSE = "closely-checkout-link:v1";
/**
 * How long a started checkout can take to become a subscription (abandoned-
 * checkout emails, tabs left open). The signature already binds the user id,
 * so a long window only lets a link attach a subscription to its own user.
 */
export const LINK_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
/** Allowance for clock differences between this server and Paddle. */
const CLOCK_SKEW_MS = 5 * 60 * 1000;

export type CheckoutLink = { user_id: string; link_issued_at: number; link_sig: string };

function signature(userId: string, issuedAt: number, secret: string): string {
  return createHmac("sha256", secret).update(`${PURPOSE}:${userId.toLowerCase()}:${issuedAt}`).digest("hex");
}

/** customData for Paddle.Checkout.open, built on the server for the signed-in user. */
export function signCheckoutLink(userId: string, secret: string, now = Date.now()): CheckoutLink {
  const issuedAt = Math.floor(now / 1000);
  return { user_id: userId.toLowerCase(), link_issued_at: issuedAt, link_sig: signature(userId, issuedAt, secret) };
}

/**
 * The user id from a subscription's custom_data, if the server signed it and
 * the checkout started at most 30 days before the event (and not in the future).
 */
export function verifyCheckoutLink(customData: unknown, secret: string, eventAt: string | number): string | null {
  if (!customData || typeof customData !== "object" || !secret) return null;
  const data = customData as Record<string, unknown>;
  const userId = data.user_id;
  const issuedAt = data.link_issued_at;
  const sig = data.link_sig;
  if (typeof userId !== "string" || !UUID.test(userId)) return null;
  if (typeof issuedAt !== "number" || !Number.isInteger(issuedAt)) return null;
  if (typeof sig !== "string" || !/^[0-9a-f]{64}$/.test(sig)) return null;

  const eventMs = typeof eventAt === "number" ? eventAt : Date.parse(eventAt);
  if (!Number.isFinite(eventMs)) return null;
  const issuedMs = issuedAt * 1000;
  if (issuedMs > eventMs + CLOCK_SKEW_MS || eventMs - issuedMs > LINK_MAX_AGE_MS) return null;

  const expected = Buffer.from(signature(userId, issuedAt, secret), "hex");
  const given = Buffer.from(sig, "hex");
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return userId.toLowerCase();
}
