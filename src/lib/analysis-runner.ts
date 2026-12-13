import "server-only";

import { runAnalysis } from "@/lib/ai/analyze";
import { AnalysisError, scrubForLog } from "@/lib/ai/claude";
import { PROMPT_VERSION } from "@/lib/ai/schema";
import type { createAdminClient } from "@/lib/supabase/admin";
import { TRANSCRIPT_MIN_CHARS } from "@/lib/transcript";
import { truncateTranscript, utterancesToTranscript } from "@/lib/transcript-files";
import {
  deleteTranscription,
  getTranscription,
  submitTranscription,
  TranscriptionError,
} from "@/lib/transcription/assemblyai";
import { nameSpeakers } from "@/lib/transcription/speakers";
import { RECORDINGS_BUCKET } from "@/lib/uploads";
import { isMissingTableError } from "@/lib/usage";

/**
 * Background work for an analysis, shared by the New analysis actions, the
 * AssemblyAI webhook and the report page's status check. Every write uses
 * the secret key and is scoped by the row's user id. Callers run these in
 * after(), within their route's maxDuration (300 s).
 *
 * Recording lifecycle: inserted as processing/transcribing → AssemblyAI
 * fetches the file from a signed URL → on "completed" one caller claims the
 * row (transcribing → analyzing, atomically, so the webhook and the status
 * check never both run it) → the recording and AssemblyAI's transcript are
 * deleted → the Claude agents run → completed (credit used) or failed (no
 * credit).
 */

type Admin = ReturnType<typeof createAdminClient>;

export type AnalysisJob = {
  id: string;
  userId: string;
  createdAt: string;
  title: string;
  prospectCompany: string | null;
  dealContext: string | null;
  transcript: string;
};

/** Signed download URL lifetime for the transcription service: it fetches the file when the job starts. */
const SIGNED_URL_SECONDS = 2 * 60 * 60;
/** Uploads older than this that no analysis is using are deleted. */
const ORPHAN_UPLOAD_MS = 3 * 60 * 60 * 1000;

/** User-facing copy for each failure. Never includes provider or stack details. */
export function failureMessage(err: unknown): string {
  if (err instanceof AnalysisError) {
    switch (err.code) {
      case "timeout":
        return "The analysis took too long and was stopped.";
      case "rate_limited":
        return "The AI service is busy right now. Try again in a minute.";
      case "invalid_output":
        return "The AI returned a response we couldn't use.";
      case "refused":
        return "The AI declined to analyze this conversation.";
      case "not_configured":
        return "Analysis isn't configured on this server yet.";
      default:
        return "The AI service returned an error.";
    }
  }
  if (err instanceof TranscriptionError) return "We couldn't transcribe this recording.";
  return "Something went wrong while analyzing.";
}

/** Marks the analysis failed (no credit). Callers delete any recording themselves; the pointer is cleared here. */
export async function markFailed(admin: Admin, id: string, userId: string, message: string) {
  await admin
    .from("analyses")
    .update({
      status: "failed",
      processing_stage: null,
      recording_path: null,
      error_message: `${message} No credit was used.`.slice(0, 500),
      completed_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", userId);
}

/** Runs the Claude agents on a stored transcript and records the result (and the credit). */
export async function runAndStore(admin: Admin, job: AnalysisJob): Promise<void> {
  const { id, userId } = job;
  try {
    const outcome = await runAnalysis({
      title: job.title,
      prospectCompany: job.prospectCompany,
      dealContext: job.dealContext,
      transcript: job.transcript,
    });
    const { error: updateError } = await admin
      .from("analyses")
      .update({
        status: "completed",
        processing_stage: null,
        result: outcome.result,
        interest_score: outcome.interestScore,
        buying_signal_count: outcome.buyingSignalCount,
        model: outcome.model,
        prompt_version: PROMPT_VERSION,
        completed_at: new Date().toISOString(),
        error_message: null,
      })
      .eq("id", id)
      .eq("user_id", userId);
    if (updateError) throw new Error("update failed");
    // The credit is consumed now. The ledger entry outlives the analysis, so
    // deleting it later doesn't hand the credit back.
    const { error: ledgerError } = await admin
      .from("usage_events")
      .insert({ user_id: userId, analysis_id: id, created_at: job.createdAt });
    if (ledgerError && !isMissingTableError(ledgerError)) {
      console.error(`[analysis ${id}] usage event not recorded code=${ledgerError.code ?? "n/a"}`);
    }
  } catch (err) {
    // Sanitized: error category + provider status/code + scrubbed reason.
    // Never transcript text, model output or the API key.
    console.error(
      err instanceof AnalysisError
        ? `[analysis ${id}] failed code=${err.code} ${err.diagnostic}`
        : `[analysis ${id}] failed code=internal error=${(err as Error)?.name ?? "unknown"} reason="${scrubForLog((err as Error)?.message ?? "")}"`
    );
    await markFailed(admin, id, userId, failureMessage(err));
  }
}

/** Deletes an uploaded recording. Best effort: the orphan sweep catches anything left. */
export async function deleteRecording(admin: Admin, path: string | null | undefined) {
  if (!path) return;
  const { error } = await admin.storage.from(RECORDINGS_BUCKET).remove([path]);
  if (error) console.warn(`[recording] delete failed: ${error.message.slice(0, 120)}`);
}

/** Deletes this user's uploads that are older than 3 hours (abandoned or left behind by a crash). */
export async function sweepOrphanUploads(admin: Admin, userId: string) {
  const { data, error } = await admin.storage.from(RECORDINGS_BUCKET).list(userId, { limit: 100 });
  if (error || !data) return;
  const cutoff = Date.now() - ORPHAN_UPLOAD_MS;
  const old = data.filter((o) => o.id && o.created_at && new Date(o.created_at).getTime() < cutoff).map((o) => `${userId}/${o.name}`);
  if (old.length) await admin.storage.from(RECORDINGS_BUCKET).remove(old);
}

/** Runs the orphan sweep for every user folder in the bucket (daily cron). Returns the folders checked. */
export async function sweepAllOrphanUploads(admin: Admin): Promise<number> {
  let checked = 0;
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await admin.storage.from(RECORDINGS_BUCKET).list("", { limit: 1000, offset });
    if (error || !data?.length) break;
    // Folders (one per user) come back without an id.
    for (const folder of data.filter((o) => !o.id)) {
      await sweepOrphanUploads(admin, folder.name);
      checked++;
    }
    if (data.length < 1000) break;
  }
  return checked;
}

/** Hands an uploaded recording to the transcription service. On failure the row fails and the file is deleted. */
export async function startTranscription(admin: Admin, row: { id: string; userId: string; recordingPath: string }) {
  try {
    const { data, error } = await admin.storage.from(RECORDINGS_BUCKET).createSignedUrl(row.recordingPath, SIGNED_URL_SECONDS);
    if (error || !data?.signedUrl) throw new Error("signed url failed");
    const transcriptionId = await submitTranscription(data.signedUrl);
    const { error: updateError } = await admin
      .from("analyses")
      .update({ transcription_id: transcriptionId })
      .eq("id", row.id)
      .eq("user_id", row.userId);
    if (updateError) {
      await deleteTranscription(transcriptionId);
      throw new Error("update failed");
    }
  } catch (err) {
    console.error(
      `[recording ${row.id}] transcription not started ${err instanceof TranscriptionError ? err.diagnostic : `error=${(err as Error)?.message ?? "unknown"}`}`
    );
    await markFailed(admin, row.id, row.userId, "We couldn't start transcribing this recording.");
    await deleteRecording(admin, row.recordingPath);
  }
}

const RECORDING_COLUMNS =
  "id, user_id, created_at, title, prospect_company, deal_context, status, processing_stage, analysis_started_at, recording_path, transcription_id";

type RecordingRow = {
  id: string;
  user_id: string;
  created_at: string;
  title: string;
  prospect_company: string | null;
  deal_context: string | null;
  status: string;
  processing_stage: string | null;
  analysis_started_at: string | null;
  recording_path: string | null;
  transcription_id: string | null;
};

/** missing: no analysis has this transcription (e.g. it was deleted while transcribing). */
export type TranscriptionCheck = "pending" | "started" | "failed" | "done" | "missing";

/**
 * Checks a recording's transcription and, once it's ready, claims the row and
 * runs the analysis. Safe to call repeatedly and concurrently. Pass either
 * the transcription id (webhook) or the analysis id and its user (status check).
 */
export async function advanceTranscription(
  admin: Admin,
  by: { transcriptionId: string } | { id: string; userId: string }
): Promise<TranscriptionCheck> {
  let query = admin.from("analyses").select(RECORDING_COLUMNS);
  query = "transcriptionId" in by ? query.eq("transcription_id", by.transcriptionId) : query.eq("id", by.id).eq("user_id", by.userId);
  const { data } = await query.maybeSingle();
  const row = data as RecordingRow | null;
  if (!row) return "missing";
  // Already claimed (analysis_started_at set) or past transcription: nothing to do.
  if (row.status !== "processing" || row.processing_stage !== "transcribing" || row.analysis_started_at || !row.transcription_id) return "done";

  const t = await getTranscription(row.transcription_id);
  if (t.status === "queued" || t.status === "processing") return "pending";

  // Claim: only one caller moves the row on. The row stays 'transcribing'
  // (a transcript is required past that stage) until the transcript is
  // saved; analysis_started_at marks it claimed and starts the stuck timer.
  const { data: claimed, error: claimError } = await admin
    .from("analyses")
    .update(
      t.status === "completed"
        ? { analysis_started_at: new Date().toISOString() }
        : {
            status: "failed",
            processing_stage: null,
            recording_path: null,
            error_message: "We couldn't transcribe this recording. Check that it contains speech and try again. No credit was used.",
            completed_at: new Date().toISOString(),
          }
    )
    .eq("id", row.id)
    .eq("user_id", row.user_id)
    .eq("status", "processing")
    .eq("processing_stage", "transcribing")
    .is("analysis_started_at", null)
    .select("id");
  if (claimError) console.error(`[recording ${row.id}] claim failed code=${claimError.code ?? "n/a"}`);
  if (!claimed?.length) return "done";

  if (t.status === "error") {
    console.error(`[recording ${row.id}] transcription failed reason="${(t.error ?? "").replace(/\s+/g, " ").slice(0, 200)}"`);
    await deleteRecording(admin, row.recording_path);
    await deleteTranscription(row.transcription_id);
    return "failed";
  }

  const names = await nameSpeakers(t.utterances, row.deal_context);
  const { text, truncated } = truncateTranscript(utterancesToTranscript(t.utterances, names));

  // The transcript now lives in our database: drop both copies of the recording.
  await deleteRecording(admin, row.recording_path);
  await deleteTranscription(row.transcription_id);

  if (text.length < TRANSCRIPT_MIN_CHARS) {
    await markFailed(admin, row.id, row.user_id, "We couldn't hear enough conversation in this recording to analyze it.");
    return "failed";
  }

  const { error } = await admin
    .from("analyses")
    .update({
      transcript: text,
      transcript_truncated: truncated,
      processing_stage: "analyzing",
      recording_path: null,
      ...(t.seconds ? { recording_seconds: Math.round(t.seconds) } : {}),
    })
    .eq("id", row.id)
    .eq("user_id", row.user_id);
  if (error) {
    await markFailed(admin, row.id, row.user_id, "Something went wrong while saving the transcript.");
    return "failed";
  }

  await runAndStore(admin, {
    id: row.id,
    userId: row.user_id,
    createdAt: row.created_at,
    title: row.title,
    prospectCompany: row.prospect_company,
    dealContext: row.deal_context,
    transcript: text,
  });
  return "started";
}
