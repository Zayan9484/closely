import { createBillingStore, getBillingConfig } from "@/lib/billing/server";
import { processPaddleWebhook, webhookLogLine } from "@/lib/billing/webhook";

/**
 * Paddle notification destination: POST /api/webhooks/paddle
 *
 * Verifies Paddle-Signature against the raw body, then applies the event
 * (see src/lib/billing/webhook.ts). Paddle expects a 2xx within 5 seconds;
 * the work here is a handful of small database writes.
 */
export async function POST(request: Request) {
  const config = getBillingConfig();
  if (!config) {
    console.warn("[paddle] webhook received but billing isn't configured (see .env.example)");
    return Response.json({ error: "not_configured" }, { status: 503 });
  }

  // The exact bytes Paddle signed: read as text, never parse first.
  const rawBody = await request.text();
  const signature = request.headers.get("paddle-signature");

  try {
    const outcome = await processPaddleWebhook({
      rawBody,
      signature,
      secret: config.webhookSecret,
      prices: config.prices,
      store: createBillingStore(),
    });
    const line = webhookLogLine(outcome);
    if (outcome.status !== 200 || ["unknown_user", "unknown_price", "other_subscription"].includes(outcome.result)) {
      console.warn(line);
    } else {
      console.info(line);
    }
    return Response.json({ result: outcome.result }, { status: outcome.status });
  } catch (error) {
    // Database trouble: 500 so Paddle retries. Message only, never the payload.
    console.error(`[paddle] webhook failed: ${error instanceof Error ? error.message : "unknown error"}`);
    return Response.json({ error: "failed" }, { status: 500 });
  }
}
