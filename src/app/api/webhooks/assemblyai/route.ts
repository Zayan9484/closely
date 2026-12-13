import { after } from "next/server";

import { advanceTranscription } from "@/lib/analysis-runner";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteTranscription, isTranscriptionConfigured, isValidWebhookSecret, WEBHOOK_HEADER } from "@/lib/transcription/assemblyai";

/**
 * AssemblyAI "transcript ready" webhook: POST /api/webhooks/assemblyai
 *
 * Authenticated by the secret header set when the job was submitted
 * (ASSEMBLYAI_WEBHOOK_SECRET). AssemblyAI expects a 2xx within 10 s, so the
 * transcript is fetched and analyzed in after(), within this route's 300 s.
 * The body only names the transcript; its status and text are always read
 * back from AssemblyAI, never trusted from the request.
 */
export const maxDuration = 300;

const ID = /^[A-Za-z0-9-]{8,100}$/;

export async function POST(request: Request) {
  if (!isTranscriptionConfigured() || !process.env.SUPABASE_SECRET_KEY) {
    return Response.json({ error: "not_configured" }, { status: 503 });
  }
  if (!isValidWebhookSecret(request.headers.get(WEBHOOK_HEADER))) {
    console.warn("[transcription] webhook rejected: bad secret");
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  if (Number(request.headers.get("content-length") ?? "0") > 64 * 1024) {
    return Response.json({ error: "too_large" }, { status: 413 });
  }
  const body = (await request.json().catch(() => null)) as { transcript_id?: unknown } | null;
  const transcriptId = typeof body?.transcript_id === "string" && ID.test(body.transcript_id) ? body.transcript_id : null;
  if (!transcriptId) return Response.json({ error: "invalid" }, { status: 400 });

  after(async () => {
    try {
      const admin = createAdminClient();
      const outcome = await advanceTranscription(admin, { transcriptionId: transcriptId });
      // The analysis was deleted while transcribing: don't keep the transcript.
      if (outcome === "missing") await deleteTranscription(transcriptId);
    } catch (err) {
      console.error(`[transcription] webhook processing failed error=${(err as Error)?.name ?? "unknown"}`);
    }
  });
  return Response.json({ result: "accepted" });
}
