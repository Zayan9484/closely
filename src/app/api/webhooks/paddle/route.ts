import { createBillingStore, getBillingConfig } from "@/lib/billing/server";
import { processPaddleWebhook, webhookLogLine } from "@/lib/billing/webhook";

/** 1 MB: generous for Paddle's JSON events (a few KB each). */
const MAX_BODY_BYTES = 1024 * 1024;

/** The body as UTF-8 text, or null as soon as it exceeds `limit` bytes. */
async function readBodyUpTo(request: Request, limit: number): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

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

  // Paddle events are a few KB. Refuse anything far larger before reading it.
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) {
    console.warn("[paddle] webhook rejected: body too large");
    return Response.json({ result: "too_large" }, { status: 413 });
  }

  // The exact bytes Paddle signed: read as text, never parse first. Counted
  // in bytes as they stream in, so a body without Content-Length can't be
  // buffered past the limit either.
  const rawBody = await readBodyUpTo(request, MAX_BODY_BYTES);
  if (rawBody === null) {
    console.warn("[paddle] webhook rejected: body too large");
    return Response.json({ result: "too_large" }, { status: 413 });
  }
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
    if (outcome.status !== 200 || ["unknown_user", "unverified_link", "unknown_price", "other_subscription"].includes(outcome.result)) {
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
