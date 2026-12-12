// Gemini connectivity diagnostic.
//
//   npm run diagnose:gemini      (reads GEMINI_API_KEY and GEMINI_MODEL from .env.local)
//
// Makes a few minimal calls with the same SDK (@google/genai), API
// (Interactions) and model the app uses, then lists the models this key can
// see. Prints only HTTP status, error code and a scrubbed error message.
// The API key is NEVER printed, not even partially.
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY ?? "";
const model = process.env.GEMINI_MODEL ?? "";
const thinking = process.env.GEMINI_THINKING_LEVEL || undefined;
const generation = thinking ? { generation_config: { thinking_level: thinking } } : {};

const KEY_PATTERNS = [/AIza[0-9A-Za-z_-]{10,}/g, /AQ\.[0-9A-Za-z._-]{10,}/g, /ya29\.[0-9A-Za-z._-]{10,}/g];

function scrub(text: string): string {
  let out = text;
  if (apiKey) out = out.split(apiKey).join("[redacted-key]");
  for (const re of KEY_PATTERNS) out = out.replace(re, "[redacted-key]");
  return out.replace(/\s+/g, " ").slice(0, 400);
}

function describeError(err: unknown): string {
  const e = err as { status?: number; code?: string | number; name?: string; message?: string; error?: unknown; body?: unknown };
  // Google's payload lives in `body` (JSON, sometimes wrapped in an array); prefer it.
  try {
    const parsed = typeof e?.body === "string" ? JSON.parse(e.body) : e?.body;
    const inner = (Array.isArray(parsed) ? parsed[0] : parsed)?.error as
      | { code?: number; status?: string; message?: string; details?: { reason?: string }[] }
      | undefined;
    if (inner?.message) {
      const reason = inner.details?.find((d) => d?.reason)?.reason;
      return [
        `http_status=${e?.status ?? inner.code ?? "n/a"}`,
        `error_code=${[inner.status, reason].filter(Boolean).join("/") || "n/a"}`,
        `message="${scrub(inner.message)}"`,
      ].join("  ");
    }
  } catch {
    // fall through to the generic handling below
  }
  let providerStatus: string | undefined;
  let providerCode: string | number | undefined;
  let message = e?.message ?? String(err);
  // Provider errors often carry a JSON body: {"error":{"code":403,"message":"…","status":"PERMISSION_DENIED"}}
  const body = (e?.error ?? (() => {
    const m = /\{[\s\S]*\}/.exec(message);
    try {
      return m ? JSON.parse(m[0]) : undefined;
    } catch {
      return undefined;
    }
  })()) as { error?: { code?: number; status?: string; message?: string } } | { code?: number; status?: string; message?: string } | undefined;
  const inner = (body && "error" in body ? body.error : body) as { code?: number; status?: string; message?: string } | undefined;
  if (inner) {
    providerStatus = inner.status;
    providerCode = inner.code;
    if (inner.message) message = inner.message;
  }
  return [
    `http_status=${e?.status ?? providerCode ?? "n/a"}`,
    `error_code=${providerStatus ?? e?.code ?? e?.name ?? "n/a"}`,
    `message="${scrub(message)}"`,
  ].join("  ");
}

async function step(label: string, fn: () => Promise<string>) {
  process.stdout.write(`\n▶ ${label}\n`);
  try {
    console.log(`  OK  ${await fn()}`);
    return true;
  } catch (err) {
    console.log(`  FAIL  ${describeError(err)}`);
    return false;
  }
}

const TINY_SCHEMA = { type: "object", properties: { ok: { type: "boolean" } }, required: ["ok"] };

async function main() {
  console.log("Gemini diagnostic (the key is never printed)");
  console.log(`  GEMINI_API_KEY set: ${Boolean(apiKey)}`);
  console.log(`  key format: starts with "AIza" (Gemini Developer API key): ${apiKey.startsWith("AIza")}`);
  console.log(`  key format: starts with "AQ." : ${apiKey.startsWith("AQ.")}`);
  console.log(`  key has surrounding quotes/whitespace: ${apiKey !== apiKey.trim() || /^["']|["']$/.test(apiKey)}`);
  console.log(`  GEMINI_MODEL: ${model || "(not set)"}`);
  console.log(`  GEMINI_THINKING_LEVEL: ${thinking ?? "(not set: model default)"}`);
  if (!apiKey || !model) process.exit(1);

  const ai = new GoogleGenAI({ apiKey });

  await step(`Interactions API, plain text, model ${model}`, async () => {
    const r = await ai.interactions.create({ model, input: "Reply with the single word OK.", store: false, ...generation });
    return `status=${r.status} output="${scrub(r.output_text ?? "")}"`;
  });

  await step(`Interactions API, JSON structured output (as the app calls it), model ${model}`, async () => {
    const r = await ai.interactions.create({
      model,
      input: 'Return {"ok": true}.',
      store: false,
      ...generation,
      response_format: { type: "text", mime_type: "application/json", schema: TINY_SCHEMA },
    });
    return `status=${r.status} output="${scrub(r.output_text ?? "")}"`;
  });

  const flash: string[] = [];
  await step("models.list (Gemini Developer API)", async () => {
    const names: string[] = [];
    const pager = await ai.models.list({ config: { pageSize: 100 } });
    for await (const m of pager) {
      const name = (m.name ?? "").replace(/^models\//, "");
      names.push(name);
      if (/flash/i.test(name) && (m.supportedActions ?? []).includes("generateContent")) flash.push(name);
    }
    return `${names.length} models visible. Flash models with generateContent: ${flash.join(", ") || "none"}`;
  });

  for (const name of flash.slice(0, 6)) {
    await step(`Structured output check: ${name}`, async () => {
      const r = await ai.interactions.create({
        model: name,
        input: 'Return {"ok": true}.',
        store: false,
        response_format: { type: "text", mime_type: "application/json", schema: TINY_SCHEMA },
      });
      return `status=${r.status} output="${scrub(r.output_text ?? "")}"`;
    });
  }

  if (apiKey.startsWith("AQ.")) {
    // AQ.-prefixed keys are issued for Vertex AI (express mode), not the Gemini Developer API.
    const vertex = new GoogleGenAI({ vertexai: true, apiKey });
    await step(`Vertex AI express mode (vertexai: true), generateContent, model ${model}`, async () => {
      const r = await vertex.models.generateContent({ model, contents: "Reply with the single word OK." });
      return `output="${scrub(r.text ?? "")}"`;
    });
  }
}

main();
