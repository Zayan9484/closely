import "server-only";

import { Environment, LogLevel, Paddle } from "@paddle/paddle-node-sdk";

import { readBillingConfig, type BillingConfig } from "@/lib/billing/config";
import type { BillingStore, StoredSubscription } from "@/lib/billing/webhook";
import type { PlanId } from "@/lib/plans";
import { isPreviewMode } from "@/lib/preview";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * The Paddle config, or null when billing isn't usable here: preview mode,
 * no Supabase secret key (the webhook writes with it), or any Paddle variable
 * missing. Every billing entry point checks this first.
 */
export function getBillingConfig(): BillingConfig | null {
  if (isPreviewMode() || !process.env.SUPABASE_SECRET_KEY) return null;
  return readBillingConfig(process.env);
}

export function isBillingConfigured(): boolean {
  return getBillingConfig() !== null;
}

/** True when billing is configured against Paddle's sandbox (show "Test mode"). */
export function isBillingSandbox(): boolean {
  return getBillingConfig()?.environment === "sandbox";
}

export function getPaddle(config: BillingConfig): Paddle {
  return new Paddle(config.apiKey, {
    environment: config.environment === "sandbox" ? Environment.sandbox : Environment.production,
    logLevel: LogLevel.error,
  });
}

/** The webhook's store: Supabase with the secret key (bypasses RLS; only ever called after signature verification). */
export function createBillingStore(): BillingStore {
  const admin = createAdminClient();
  return {
    async hasEvent(eventId) {
      const { data, error } = await admin.from("paddle_events").select("event_id").eq("event_id", eventId).maybeSingle();
      if (error) throw new Error(`paddle_events read failed (${error.code ?? "unknown"})`);
      return Boolean(data);
    },
    async recordEvent(eventId, eventType) {
      const { error } = await admin
        .from("paddle_events")
        .upsert({ event_id: eventId, event_type: eventType }, { onConflict: "event_id", ignoreDuplicates: true });
      if (error) throw new Error(`paddle_events write failed (${error.code ?? "unknown"})`);
    },
    async userExists(userId) {
      const { data, error } = await admin.from("profiles").select("id").eq("id", userId).maybeSingle();
      if (error) throw new Error(`profiles read failed (${error.code ?? "unknown"})`);
      return Boolean(data);
    },
    async findUserBySubscription(subscriptionId) {
      const { data, error } = await admin
        .from("subscriptions")
        .select("user_id")
        .eq("paddle_subscription_id", subscriptionId)
        .maybeSingle();
      if (error) throw new Error(`subscriptions read failed (${error.code ?? "unknown"})`);
      return (data?.user_id as string | undefined) ?? null;
    },
    async getSubscription(userId) {
      const { data, error } = await admin.from("subscriptions").select("*").eq("user_id", userId).maybeSingle();
      if (error) throw new Error(`subscriptions read failed (${error.code ?? "unknown"})`);
      return (data as StoredSubscription | null) ?? null;
    },
    async saveSubscription(row) {
      const { error } = await admin
        .from("subscriptions")
        .upsert({ ...row, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
      if (error) throw new Error(`subscriptions write failed (${error.code ?? "unknown"})`);
    },
    async setPlan(userId, plan: PlanId) {
      const { error } = await admin.from("profiles").update({ plan }).eq("id", userId);
      if (error) throw new Error(`profiles update failed (${error.code ?? "unknown"})`);
    },
  };
}
