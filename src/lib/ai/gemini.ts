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
  constructor(code: AnalysisErrorCode, message: string) {
    super(message);
    this.name = "AnalysisError";
    this.code = code;
  }
}

export function getGeminiConfig(): { apiKey: string; model: string } | null {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!apiKey || !model) return null;
  return { apiKey, model };
}

let client: { key: string; ai: GoogleGenAI } | null = null;
function getClient(apiKey: string): GoogleGenAI {
  if (!client || client.key !== apiKey) client = { key: apiKey, ai: new GoogleGenAI({ apiKey }) };
  return client.ai;
}

/** Returns the model's raw JSON text. Throws AnalysisError (never leaks provider details). */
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
  if (!config) throw new AnalysisError("not_configured", "Analysis isn't configured.");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort);

  try {
    const interaction = await getClient(config.apiKey).interactions.create(
      {
        model: config.model,
        system_instruction: system,
        input,
        response_format: { type: "text", mime_type: "application/json", schema },
        // Don't retain transcripts on the provider side.
        store: false,
      },
      { signal: controller.signal, timeout_ms: GEMINI_TIMEOUT_MS }
    );

    const text = interaction.output_text;
    if (interaction.status !== "completed" || !text) {
      throw new AnalysisError("invalid_output", `The model returned no usable output (${interaction.status ?? "unknown"}).`);
    }
    return { text, model: config.model };
  } catch (err) {
    if (err instanceof AnalysisError) throw err;
    if (controller.signal.aborted) throw new AnalysisError("timeout", "The analysis took too long.");
    const status = (err as { status?: number })?.status;
    if (status === 429) throw new AnalysisError("rate_limited", "The AI provider is busy.");
    // Don't propagate provider messages: they can echo request details.
    throw new AnalysisError("provider", `The AI provider returned an error${status ? ` (${status})` : ""}.`);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}
