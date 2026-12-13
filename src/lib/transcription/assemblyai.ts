import "server-only";

import type { Utterance } from "@/lib/transcript-files";

/**
 * AssemblyAI pre-recorded transcription over plain fetch (server only).
 *
 * Uses the EU endpoint by default: same price as the US one, data stays in
 * the EU, and AssemblyAI doesn't use EU-processed audio for model training.
 * AssemblyAI fetches the recording itself from a short-lived signed Storage
 * URL, so the file never passes through our functions, and calls our webhook
 * when the transcript is ready (see /api/webhooks/assemblyai).
 */

const DEFAULT_BASE_URL = "https://api.eu.assemblyai.com";
const REQUEST_TIMEOUT_MS = 20_000;
export const WEBHOOK_HEADER = "x-closely-webhook-secret";

export type TranscriptionStatus = "queued" | "processing" | "completed" | "error";

export class TranscriptionError extends Error {
  /** Sanitized detail for server logs only. */
  readonly diagnostic: string;
  constructor(message: string, diagnostic: string) {
    super(message);
    this.name = "TranscriptionError";
    this.diagnostic = diagnostic;
  }
}

const read = (name: string) => process.env[name]?.trim() || undefined;

export function isTranscriptionConfigured(): boolean {
  return Boolean(read("ASSEMBLYAI_API_KEY"));
}

function baseUrl(): string {
  const url = read("ASSEMBLYAI_BASE_URL") ?? DEFAULT_BASE_URL;
  return url.replace(/\/+$/, "");
}

/** Where AssemblyAI should send the "transcript ready" call, or null when the app isn't publicly reachable (local dev). */
export function webhookUrl(): string | null {
  const site = read("NEXT_PUBLIC_SITE_URL");
  const secret = read("ASSEMBLYAI_WEBHOOK_SECRET");
  if (!site || !secret) return null;
  try {
    const url = new URL("/api/webhooks/assemblyai", site);
    if (url.protocol !== "https:" || /^(localhost|127\.|\[::1\])/.test(url.hostname)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Constant-time comparison of the webhook header against ASSEMBLYAI_WEBHOOK_SECRET. */
export function isValidWebhookSecret(value: string | null): boolean {
  const secret = read("ASSEMBLYAI_WEBHOOK_SECRET");
  if (!secret || !value || value.length !== secret.length) return false;
  let diff = 0;
  for (let i = 0; i < secret.length; i++) diff |= secret.charCodeAt(i) ^ value.charCodeAt(i);
  return diff === 0;
}

async function call<T>(method: "GET" | "POST" | "DELETE", path: string, body?: unknown): Promise<T> {
  const key = read("ASSEMBLYAI_API_KEY");
  if (!key) throw new TranscriptionError("Transcription isn't configured.", "ASSEMBLYAI_API_KEY is not set");
  let res: Response;
  try {
    res = await fetch(`${baseUrl()}${path}`, {
      method,
      headers: { authorization: key, ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (err) {
    throw new TranscriptionError("The transcription service didn't respond.", `${method} ${path.replace(/[0-9a-f-]{20,}/gi, ":id")} error=${(err as Error)?.name ?? "unknown"}`);
  }
  if (!res.ok) {
    // The body may echo request details; log only its error string, trimmed.
    const detail = await res.json().then((j: { error?: unknown }) => String(j?.error ?? ""), () => "");
    throw new TranscriptionError(
      res.status === 429 ? "The transcription service is busy." : "The transcription service returned an error.",
      `${method} ${path.replace(/[0-9a-f-]{20,}/gi, ":id")} http=${res.status} reason="${detail.replace(/\s+/g, " ").slice(0, 200)}"`
    );
  }
  return (await res.json()) as T;
}

/** Starts a transcription of the file at `audioUrl`. Returns AssemblyAI's transcript id. */
export async function submitTranscription(audioUrl: string): Promise<string> {
  const hook = webhookUrl();
  const secret = read("ASSEMBLYAI_WEBHOOK_SECRET");
  const job = await call<{ id?: string }>("POST", "/v2/transcript", {
    audio_url: audioUrl,
    speaker_labels: true,
    speaker_options: { min_speakers_expected: 2, max_speakers_expected: 8 },
    language_detection: true,
    ...(hook && secret ? { webhook_url: hook, webhook_auth_header_name: WEBHOOK_HEADER, webhook_auth_header_value: secret } : {}),
  });
  if (!job.id) throw new TranscriptionError("The transcription service returned an error.", "POST /v2/transcript no id");
  return job.id;
}

export type TranscriptResult = {
  status: TranscriptionStatus;
  utterances: Utterance[];
  /** Provider error text, for logs only. */
  error: string | null;
  seconds: number | null;
};

export async function getTranscription(id: string): Promise<TranscriptResult> {
  const t = await call<{
    status?: string;
    error?: string | null;
    audio_duration?: number | null;
    utterances?: { speaker?: string; text?: string }[] | null;
    text?: string | null;
  }>("GET", `/v2/transcript/${encodeURIComponent(id)}`);
  const status = (["queued", "processing", "completed", "error"] as const).find((s) => s === t.status) ?? "processing";
  let utterances = (t.utterances ?? [])
    .filter((u) => typeof u.text === "string" && u.text.trim())
    .map((u) => ({ speaker: String(u.speaker ?? "?"), text: u.text!.trim() }));
  // No diarization output (e.g. a single speaker): fall back to the plain text.
  if (!utterances.length && t.text?.trim()) utterances = [{ speaker: "A", text: t.text.trim() }];
  return { status, utterances, error: t.error ?? null, seconds: typeof t.audio_duration === "number" ? t.audio_duration : null };
}

/** Deletes the transcript (and AssemblyAI's copy of anything tied to it). Best effort. */
export async function deleteTranscription(id: string): Promise<void> {
  try {
    await call("DELETE", `/v2/transcript/${encodeURIComponent(id)}`);
  } catch (err) {
    console.warn(`[transcription] delete failed ${err instanceof TranscriptionError ? err.diagnostic : "unknown"}`);
  }
}
