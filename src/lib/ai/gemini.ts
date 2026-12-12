import "server-only";

import { GoogleGenAI } from "@google/genai";

/**
 * Gemini access via @google/genai's Interactions API (the SDK's standard
 * interface for new code). Server only: reads GEMINI_API_KEY.
 */

export const GEMINI_TIMEOUT_MS = 55_000;

export type AnalysisErrorCode = "not_configured" | "timeout" | "provider" | "invalid_output" | "rate_limited";

export class AnalysisError extends Error {
  readonly code: AnalysisErrorCode;
  /**
   * Sanitized detail for SERVER LOGS ONLY (HTTP status, provider error code,
   * scrubbed reason). Never contains the API key, transcript text or model
   * output, and is never shown to users.
   */
  readonly diagnostic: string;
  constructor(code: AnalysisErrorCode, message: string, diagnostic = "") {
    super(message);
    this.name = "AnalysisError";
    this.code = code;
    this.diagnostic = diagnostic;
  }
}

/** Model IDs look like "gemini-3.7-flash" (optionally prefixed "models/"). */
const MODEL_ID = /^(models\/)?[a-z0-9][a-z0-9._-]*$/i;
const THINKING_LEVELS = ["minimal", "low", "medium", "high", "xhigh"] as const;
export type ThinkingLevel = (typeof THINKING_LEVELS)[number];

/** Describes what's wrong with the Gemini env config, or null if it's usable. Never includes values. */
export function geminiConfigProblem(): string | null {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!apiKey) return "GEMINI_API_KEY is not set";
  if (apiKey !== apiKey.trim() || /^["']|["']$/.test(apiKey)) return "GEMINI_API_KEY has surrounding whitespace or quotes";
  if (!model) return "GEMINI_MODEL is not set";
  if (!MODEL_ID.test(model)) {
    return `GEMINI_MODEL is malformed${model.includes("=") ? " (contains '=': is the variable name repeated in the value?)" : ""}`;
  }
  const thinking = process.env.GEMINI_THINKING_LEVEL;
  if (thinking && !THINKING_LEVELS.includes(thinking as ThinkingLevel)) {
    return `GEMINI_THINKING_LEVEL must be one of ${THINKING_LEVELS.join(", ")}`;
  }
  return null;
}

export function getGeminiConfig(): { apiKey: string; model: string; thinkingLevel?: ThinkingLevel } | null {
  if (geminiConfigProblem()) return null;
  return {
    apiKey: process.env.GEMINI_API_KEY!,
    model: process.env.GEMINI_MODEL!,
    // Optional. Thinking adds latency; lower levels keep calls inside the
    // 60s request budget. Unset = the model's default.
    thinkingLevel: (process.env.GEMINI_THINKING_LEVEL as ThinkingLevel | undefined) || undefined,
  };
}

const KEY_PATTERNS = [/AIza[0-9A-Za-z_-]{10,}/g, /AQ\.[0-9A-Za-z._-]{10,}/g, /ya29\.[0-9A-Za-z._-]{10,}/g];

/** Removes anything key-like and truncates; safe to write to server logs. */
export function scrubForLog(text: string, apiKey?: string): string {
  let out = text;
  if (apiKey) out = out.split(apiKey).join("[redacted-key]");
  for (const re of KEY_PATTERNS) out = out.replace(re, "[redacted-key]");
  return out.replace(/\s+/g, " ").trim().slice(0, 300);
}

type GoogleErrorBody = {
  code?: number;
  status?: string;
  message?: string;
  details?: { reason?: string }[];
};

/**
 * Extracts Google's error payload. The SDK keeps it in `body` (a JSON string,
 * sometimes wrapped in an array); `message` and `error` can be uninformative,
 * and class names are minified in production builds, so neither is used.
 */
export function parseProviderError(err: unknown): { http?: number; status?: string; reason?: string; message?: string } {
  const e = err as { status?: number; statusCode?: number; body?: unknown; message?: string };
  let payload: GoogleErrorBody | undefined;
  const raw = e?.body;
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    const first = Array.isArray(parsed) ? parsed[0] : parsed;
    payload = (first as { error?: GoogleErrorBody })?.error ?? (first as GoogleErrorBody | undefined);
  } catch {
    payload = undefined;
  }
  const reason = payload?.details?.find((d) => d?.reason)?.reason;
  // Fall back to the SDK message only when it says something (not the generic "API error occurred: {…}").
  const fallback = e?.message && !/API error occurred/i.test(e.message) ? e.message : undefined;
  return {
    http: e?.status ?? e?.statusCode ?? payload?.code,
    status: payload?.status,
    reason,
    message: payload?.message ?? fallback,
  };
}

/** "http=400 provider_code=INVALID_ARGUMENT/API_KEY_INVALID reason=\"…\"" from an SDK/provider error. */
function providerDiagnostic(err: unknown, apiKey: string): string {
  const p = parseProviderError(err);
  const code = [p.status, p.reason].filter(Boolean).join("/") || "n/a";
  return `http=${p.http ?? "n/a"} provider_code=${code} reason="${scrubForLog(p.message ?? "no message", apiKey)}"`;
}

let client: { key: string; ai: GoogleGenAI } | null = null;
function getClient(apiKey: string): GoogleGenAI {
  if (!client || client.key !== apiKey) client = { key: apiKey, ai: new GoogleGenAI({ apiKey }) };
  return client.ai;
}

/** Returns the model's raw JSON text. Throws AnalysisError (user message is generic; detail goes to `diagnostic`). */
export async function generateStructured({
  system,
  input,
  schema,
  signal,
}: {
  system: string;
  input: string;
  schema: Record<string, unknown>;
  signal?: AbortSignal;
}): Promise<{ text: string; model: string }> {
  const config = getGeminiConfig();
  if (!config) throw new AnalysisError("not_configured", "Analysis isn't configured.", geminiConfigProblem() ?? "");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort);

  // The SDK (3.9) doesn't reliably cancel an in-flight request when the
  // signal aborts, so enforce the deadline here: whichever settles first wins.
  const deadline = new Promise<never>((_, reject) => {
    const fail = () => reject(new AnalysisError("timeout", "The analysis took too long.", `deadline_exceeded model=${config.model}`));
    if (controller.signal.aborted) fail();
    else controller.signal.addEventListener("abort", fail, { once: true });
  });
  deadline.catch(() => {});

  try {
    const request = getClient(config.apiKey).interactions.create(
      {
        model: config.model,
        system_instruction: system,
        input,
        response_format: { type: "text", mime_type: "application/json", schema },
        ...(config.thinkingLevel ? { generation_config: { thinking_level: config.thinkingLevel } } : {}),
        // Don't retain transcripts on the provider side.
        store: false,
      },
      { signal: controller.signal, timeout_ms: GEMINI_TIMEOUT_MS }
    );
    // If the deadline wins, the request may still settle later; don't let that surface as unhandled.
    request.catch(() => {});
    const interaction = await Promise.race([request, deadline]);

    const text = interaction.output_text;
    if (interaction.status !== "completed" || !text) {
      throw new AnalysisError(
        "invalid_output",
        "The model returned no usable output.",
        `interaction_status=${interaction.status ?? "unknown"} has_text=${Boolean(text)} model=${config.model}`
      );
    }
    return { text, model: config.model };
  } catch (err) {
    if (err instanceof AnalysisError) throw err;
    const detail = `${providerDiagnostic(err, config.apiKey)} model=${config.model}`;
    const status = (err as { status?: number })?.status;
    // An HTTP error from the provider is reported as such, even if the deadline also passed.
    if (status === 429) throw new AnalysisError("rate_limited", "The AI provider is busy.", detail);
    if (!status && controller.signal.aborted) throw new AnalysisError("timeout", "The analysis took too long.", detail);
    // Users get a generic message; the scrubbed detail is for server logs.
    throw new AnalysisError("provider", "The AI provider returned an error.", detail);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}
