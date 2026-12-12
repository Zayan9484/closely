import "server-only";

import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

/**
 * Claude access via the official Anthropic SDK (server only).
 *
 * Each agent has its own model and effort, configurable by env var; the
 * default model is Claude Sonnet 5.5. Retries (429, 5xx, timeouts, dropped
 * connections) are done by the SDK with exponential backoff that honors
 * `retry-after`; our own code only retries an output that fails the schema.
 * An overall deadline is enforced with an AbortSignal.
 */

export type AgentName = "deal" | "coach" | "dynamics";

export const DEFAULT_MODEL = "claude-sonnet-5-5";
export const DEFAULT_EFFORT = "medium";
export const DEFAULT_MAX_RETRIES = 2;
/** Whole-analysis budget. /analyses/new sets maxDuration = 120 to cover it. */
export const ANALYSIS_TIMEOUT_MS = 110_000;
const MAX_OUTPUT_TOKENS = 16_000;

const EFFORTS = ["low", "medium", "high", "xhigh", "max"] as const;
export type Effort = (typeof EFFORTS)[number];

/** Models that accept the server-side refusal fallback (`fallbacks: "default"`). */
const FALLBACK_MODELS = new Set(["claude-sonnet-5-5", "claude-opus-5-5", "claude-opus-5", "claude-fable-5-2", "claude-fable-5-1"]);

export type AnalysisErrorCode = "not_configured" | "timeout" | "provider" | "invalid_output" | "rate_limited" | "refused";

export class AnalysisError extends Error {
  readonly code: AnalysisErrorCode;
  /**
   * Sanitized detail for SERVER LOGS ONLY (HTTP status, error type, request
   * id, scrubbed reason). Never contains the API key, transcript text or
   * model output, and is never shown to users.
   */
  readonly diagnostic: string;
  constructor(code: AnalysisErrorCode, message: string, diagnostic = "") {
    super(message);
    this.name = "AnalysisError";
    this.code = code;
    this.diagnostic = diagnostic;
  }
}

/** Model IDs look like "claude-sonnet-5-5": lowercase, digits, dots and dashes. */
const MODEL_ID = /^claude-[a-z0-9][a-z0-9.-]*$/;

const ENV = {
  model: "CLAUDE_MODEL",
  effort: "CLAUDE_EFFORT",
  perAgentModel: (a: AgentName) => `CLAUDE_MODEL_${a.toUpperCase()}`,
  perAgentEffort: (a: AgentName) => `CLAUDE_EFFORT_${a.toUpperCase()}`,
  maxRetries: "CLAUDE_MAX_RETRIES",
  fallback: "CLAUDE_REFUSAL_FALLBACK",
} as const;

export type AgentConfig = { model: string; effort: Effort; fallback: boolean };

const read = (name: string) => process.env[name]?.trim() || undefined;

/** Resolved settings for one agent: per-agent env var, then the shared one, then the default. */
export function agentConfig(agent: AgentName): AgentConfig {
  const model = read(ENV.perAgentModel(agent)) ?? read(ENV.model) ?? DEFAULT_MODEL;
  const effort = (read(ENV.perAgentEffort(agent)) ?? read(ENV.effort) ?? DEFAULT_EFFORT) as Effort;
  const fallbackSetting = read(ENV.fallback) ?? "default";
  return { model, effort, fallback: fallbackSetting !== "off" && FALLBACK_MODELS.has(model) };
}

/**
 * True when the SDK can find a sign-in profile (`ant auth login`) for local
 * development. Deployed servers use ANTHROPIC_API_KEY.
 */
function hasCliProfile(): boolean {
  if (process.env.ANTHROPIC_PROFILE) return true;
  const dir = process.env.ANTHROPIC_CONFIG_DIR ?? join(homedir(), ".config", "anthropic");
  try {
    return existsSync(dir);
  } catch {
    return false;
  }
}

/** Describes what's wrong with the Claude env config, or null if it's usable. Never includes values. */
export function claudeConfigProblem(): string | null {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key && !process.env.ANTHROPIC_AUTH_TOKEN && !hasCliProfile()) return "ANTHROPIC_API_KEY is not set";
  if (key && (key !== key.trim() || /^["']|["']$/.test(key))) return "ANTHROPIC_API_KEY has surrounding whitespace or quotes";
  for (const agent of ["deal", "coach", "dynamics"] as const) {
    const { model, effort } = agentConfig(agent);
    if (!MODEL_ID.test(model)) {
      const name = read(ENV.perAgentModel(agent)) ? ENV.perAgentModel(agent) : ENV.model;
      return `${name} is malformed${model.includes("=") ? " (contains '=': is the variable name repeated in the value?)" : ""}`;
    }
    if (!EFFORTS.includes(effort)) {
      const name = read(ENV.perAgentEffort(agent)) ? ENV.perAgentEffort(agent) : ENV.effort;
      return `${name} must be one of ${EFFORTS.join(", ")}`;
    }
  }
  const retries = read(ENV.maxRetries);
  if (retries && !/^\d+$/.test(retries)) return `${ENV.maxRetries} must be a whole number`;
  const fallback = read(ENV.fallback);
  if (fallback && !["default", "off"].includes(fallback)) return `${ENV.fallback} must be "default" or "off"`;
  return null;
}

const KEY_PATTERNS = [/sk-ant-[0-9A-Za-z_-]{10,}/g];

/** Removes anything key-like and truncates; safe to write to server logs. */
export function scrubForLog(text: string, apiKey?: string): string {
  let out = text;
  if (apiKey) out = out.split(apiKey).join("[redacted-key]");
  for (const re of KEY_PATTERNS) out = out.replace(re, "[redacted-key]");
  return out.replace(/\s+/g, " ").trim().slice(0, 300);
}

/** "http=429 type=rate_limit_error request_id=req_… reason=\"…\"" from an SDK error. */
export function providerDiagnostic(err: unknown): string {
  if (err instanceof Anthropic.APIError) {
    const body = err.error as { error?: { type?: string; message?: string } } | undefined;
    const type = body?.error?.type ?? "n/a";
    const message = body?.error?.message ?? err.message;
    return `http=${err.status ?? "n/a"} type=${type} request_id=${err.requestID ?? "n/a"} reason="${scrubForLog(message ?? "no message", process.env.ANTHROPIC_API_KEY)}"`;
  }
  return `error=${err instanceof Error ? err.name : "unknown"}`;
}

let client: { key: string; ai: Anthropic } | null = null;
function getClient(): Anthropic {
  const cacheKey = `${process.env.ANTHROPIC_API_KEY ?? ""}|${read(ENV.maxRetries) ?? ""}`;
  if (!client || client.key !== cacheKey) {
    client = {
      key: cacheKey,
      ai: new Anthropic({ maxRetries: Number(read(ENV.maxRetries) ?? DEFAULT_MAX_RETRIES) }),
    };
  }
  return client.ai;
}

/**
 * One structured-output call. Returns the schema-validated object. Throws
 * AnalysisError: the user-facing message is generic, the detail goes to
 * `diagnostic`. Output that doesn't match the schema throws "invalid_output",
 * which the caller may retry.
 */
export async function generateStructured<T>({
  agent,
  system,
  input,
  schema,
  deadline,
}: {
  agent: AgentName;
  system: string;
  input: string;
  schema: z.ZodType<T>;
  /** Epoch ms after which the call is abandoned. */
  deadline: number;
}): Promise<{ data: T; model: string }> {
  const problem = claudeConfigProblem();
  if (problem) throw new AnalysisError("not_configured", "Analysis isn't configured.", problem);
  const cfg = agentConfig(agent);
  const remaining = deadline - Date.now();
  if (remaining <= 0) throw new AnalysisError("timeout", "The analysis took too long.", `agent=${agent} deadline_exceeded_before_start`);

  try {
    const response = await getClient().beta.messages.parse(
      {
        model: cfg.model,
        max_tokens: MAX_OUTPUT_TOKENS,
        system,
        messages: [{ role: "user", content: input }],
        thinking: { type: "adaptive" },
        output_config: { effort: cfg.effort, format: betaZodOutputFormat(schema as z.ZodType<T>) },
        // On a safety decline, the API re-runs the request on a fallback model it picks by category.
        ...(cfg.fallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
      },
      { signal: AbortSignal.timeout(remaining), timeout: remaining }
    );

    if (response.stop_reason === "refusal") {
      throw new AnalysisError(
        "refused",
        "The AI declined to analyze this conversation.",
        `agent=${agent} stop_reason=refusal category=${response.stop_details?.category ?? "n/a"} model=${response.model}`
      );
    }
    if (response.stop_reason === "max_tokens") {
      throw new AnalysisError("invalid_output", "The model's response was cut off.", `agent=${agent} stop_reason=max_tokens model=${response.model}`);
    }
    if (response.parsed_output == null) {
      throw new AnalysisError("invalid_output", "The model returned no usable output.", `agent=${agent} parsed_output=null stop_reason=${response.stop_reason} model=${response.model}`);
    }
    return { data: response.parsed_output as T, model: response.model };
  } catch (err) {
    if (err instanceof AnalysisError) throw err;
    const detail = `agent=${agent} ${providerDiagnostic(err)} model=${cfg.model}`;
    if (err instanceof Anthropic.RateLimitError) throw new AnalysisError("rate_limited", "The AI provider is busy.", detail);
    if (err instanceof Anthropic.APIConnectionTimeoutError || (err instanceof Error && err.name === "AbortError") || Date.now() >= deadline) {
      throw new AnalysisError("timeout", "The analysis took too long.", detail);
    }
    if (err instanceof Anthropic.APIError) throw new AnalysisError("provider", "The AI provider returned an error.", detail);
    // Not an API error: the response arrived but failed schema validation in the SDK's parser.
    if (err instanceof Anthropic.AnthropicError) {
      throw new AnalysisError("invalid_output", "The model's response didn't match the expected format.", `agent=${agent} schema_mismatch model=${cfg.model}`);
    }
    throw new AnalysisError("provider", "The AI provider returned an error.", detail);
  }
}
