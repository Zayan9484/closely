"use server";

import { randomUUID } from "node:crypto";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";

import { claudeConfigProblem } from "@/lib/ai/claude";
import { PROMPT_VERSION } from "@/lib/ai/schema";
import { runAndStore, startTranscription, sweepOrphanUploads } from "@/lib/analysis-runner";
import { getAuthUser } from "@/lib/auth";
import { isBillingConfigured } from "@/lib/billing/server";
import { formatDate, formatShortDate } from "@/lib/dates";
import { getPlan, type PlanId } from "@/lib/plans";
import { isPreviewMode } from "@/lib/preview";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  COMPANY_MAX_CHARS,
  DEAL_CONTEXT_MAX_CHARS,
  TITLE_MAX_CHARS,
  TRANSCRIPT_MAX_CHARS,
  TRANSCRIPT_MIN_CHARS,
} from "@/lib/transcript";
import { truncateTranscript } from "@/lib/transcript-files";
import { isTranscriptionConfigured } from "@/lib/transcription/assemblyai";
import {
  AUDIO_TYPES,
  extensionOf,
  isOwnRecordingPath,
  MAX_FILES_PER_BATCH,
  MAX_RECORDING_SECONDS,
  MIN_RECORDING_SECONDS,
  RECORDINGS_BUCKET,
  recordingPath,
  STORAGE_MAX_BYTES,
  titleFromFileName,
} from "@/lib/uploads";
import { countUsageWithLedger, isMissingTableError, monthWindow, type UsageEvent } from "@/lib/usage";

type ErrorCode = "preview" | "auth" | "invalid" | "not_configured" | "quota" | "failed";

export type CreateAnalysisState =
  | { status: "idle" }
  | {
      status: "error";
      code: ErrorCode;
      message: string;
      fieldErrors?: Record<string, string>;
    };

type ActionError = Extract<CreateAnalysisState, { status: "error" }>;

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label}: use ${max.toLocaleString("en-US")} characters or fewer.`)
    .transform((v) => v || null);

const DetailsSchema = z.object({
  title: optionalText(TITLE_MAX_CHARS, "Conversation name"),
  prospectCompany: optionalText(COMPANY_MAX_CHARS, "Prospect company"),
  dealContext: optionalText(DEAL_CONTEXT_MAX_CHARS, "Deal context"),
});

const InputSchema = DetailsSchema.extend({
  transcript: z
    .string()
    .trim()
    .min(TRANSCRIPT_MIN_CHARS, `This transcript is too short to analyze reliably. Add at least ${TRANSCRIPT_MIN_CHARS} characters.`)
    .max(TRANSCRIPT_MAX_CHARS, `The limit is ${TRANSCRIPT_MAX_CHARS.toLocaleString("en-US")} characters per analysis.`),
});

function fieldErrorsOf(error: z.ZodError): ActionError {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
  return { status: "error", code: "invalid", message: "Check the highlighted fields.", fieldErrors };
}

/** Shared gate: preview, signed-in user, server configuration. */
async function gate(opts: { recordings?: boolean } = {}): Promise<{ userId: string } | ActionError> {
  if (isPreviewMode()) {
    return { status: "error", code: "preview", message: "Analysis isn't available in preview. Nothing was sent or stored." };
  }
  const user = await getAuthUser();
  if (!user) return { status: "error", code: "auth", message: "Your session has expired. Sign in again to continue." };
  const problem =
    claudeConfigProblem() ??
    (process.env.SUPABASE_SECRET_KEY ? null : "SUPABASE_SECRET_KEY is not set") ??
    (opts.recordings && !isTranscriptionConfigured() ? "ASSEMBLYAI_API_KEY is not set" : null);
  if (problem) {
    console.error(`[analysis] not configured: ${problem}`);
    return {
      status: "error",
      code: "not_configured",
      message: opts.recordings
        ? "Recording upload isn't configured on this server yet. No credit was used."
        : "Analysis isn't configured on this server yet. No credit was used.",
    };
  }
  return { userId: user.id };
}

/**
 * Quota: counted server-side from the usage ledger (deleted analyses still
 * count) plus this month's rows that have no ledger entry yet. `count`
 * analyses must all fit, so a batch either starts whole or not at all.
 */
async function checkQuota(admin: ReturnType<typeof createAdminClient>, userId: string, count: number, at: Date): Promise<ActionError | null> {
  const { start, end } = monthWindow(at);
  const [{ data: profile }, { data: monthRows, error: usageError }, ledger] = await Promise.all([
    admin.from("profiles").select("plan").eq("id", userId).maybeSingle(),
    admin
      .from("analyses")
      .select("id, status, created_at, processing_stage, analysis_started_at")
      .eq("user_id", userId)
      .gte("created_at", start.toISOString())
      .lt("created_at", end.toISOString()),
    admin
      .from("usage_events")
      .select("analysis_id, created_at")
      .eq("user_id", userId)
      .gte("created_at", start.toISOString())
      .lt("created_at", end.toISOString()),
  ]);
  if (usageError || (ledger.error && !isMissingTableError(ledger.error))) {
    return { status: "error", code: "failed", message: "We couldn't check your usage. Try again. No credit was used." };
  }
  const plan = getPlan(((profile?.plan as PlanId | undefined) ?? "free") as PlanId);
  const used = countUsageWithLedger(monthRows ?? [], ledger.error ? null : ((ledger.data ?? []) as UsageEvent[]), at);
  if (used + count <= plan.analysesPerMonth) return null;
  const left = Math.max(plan.analysesPerMonth - used, 0);
  const resets = `Your limit resets on ${formatShortDate(end.toISOString())}.${isBillingConfigured() ? "" : " Paid plans are coming soon."}`;
  return {
    status: "error",
    code: "quota",
    message:
      count > 1 && left > 0
        ? `These ${count} files need ${count} analyses, but you have ${left} left this month. Remove ${count - left} or upgrade. ${resets}`
        : `You've used ${used} of ${plan.analysesPerMonth} ${plan.name.toLowerCase()} analyses this month. ${resets}`,
  };
}

/**
 * Lifecycle: verify user → validate input → check quota → insert row
 * (processing) → redirect to the report; after the response, the Claude
 * agents run (after()) and the row is updated to completed or failed.
 *
 * Writes use the secret key, always scoped to the verified user's id.
 * Known limitation: two submits in the same instant can both pass the quota
 * check (no database-level lock yet).
 */
export async function createAnalysis(_prev: CreateAnalysisState, formData: FormData): Promise<CreateAnalysisState> {
  const g = await gate();
  if ("status" in g) return g;

  const parsed = InputSchema.safeParse({
    title: formData.get("title") ?? "",
    prospectCompany: formData.get("prospectCompany") ?? "",
    dealContext: formData.get("dealContext") ?? "",
    transcript: formData.get("transcript") ?? "",
  });
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const input = parsed.data;

  const admin = createAdminClient();
  const at = new Date();
  const quota = await checkQuota(admin, g.userId, 1, at);
  if (quota) return quota;

  const title = input.title ?? `Conversation on ${formatDate(at.toISOString())}`;
  const { data: row, error: insertError } = await admin
    .from("analyses")
    .insert({
      user_id: g.userId,
      title,
      prospect_company: input.prospectCompany,
      deal_context: input.dealContext,
      transcript: input.transcript,
      status: "processing",
      processing_stage: "analyzing",
      analysis_started_at: at.toISOString(),
      prompt_version: PROMPT_VERSION,
    })
    .select("id, created_at")
    .single();
  if (insertError || !row) {
    return { status: "error", code: "failed", message: "We couldn't start the analysis. Try again. No credit was used." };
  }
  const id = row.id as string;
  const userId = g.userId;

  // The agents run after the response is sent: the user lands on the report,
  // which shows progress and refreshes until the row is completed or failed.
  after(() =>
    runAndStore(admin, {
      id,
      userId,
      createdAt: row.created_at as string,
      title,
      prospectCompany: input.prospectCompany,
      dealContext: input.dealContext,
      transcript: input.transcript,
    })
  );

  redirect(`/analyses/${id}`);
}

// ---------------------------------------------------------------------------
// Uploads: recordings and transcript files, one analysis per file.
// ---------------------------------------------------------------------------

const RecordingFileSchema = z.object({
  name: z.string().min(1).max(255),
  size: z.number().int().positive().max(STORAGE_MAX_BYTES),
  contentType: z.enum([...new Set(Object.values(AUDIO_TYPES))] as [string, ...string[]]),
});

export type PrepareUploadsResult =
  | { status: "ok"; uploads: { path: string; token: string }[] }
  | ActionError;

/**
 * Step 1 of a batch with recordings: checks quota for the whole batch
 * (`batchSize`, transcripts included) and returns a signed upload URL token
 * per recording, so the browser uploads straight to the private `recordings`
 * bucket (never through our functions, which accept at most 4.5 MB).
 * Nothing is charged here.
 */
export async function prepareRecordingUploads(files: z.input<typeof RecordingFileSchema>[], batchSize: number): Promise<PrepareUploadsResult> {
  const g = await gate({ recordings: true });
  if ("status" in g) return g;
  const parsed = z.array(RecordingFileSchema).min(1).max(MAX_FILES_PER_BATCH).safeParse(files);
  if (!parsed.success || !Number.isInteger(batchSize) || batchSize < parsed.data.length || batchSize > MAX_FILES_PER_BATCH) {
    return { status: "error", code: "invalid", message: `Upload up to ${MAX_FILES_PER_BATCH} files, each under 50 MB.` };
  }

  const admin = createAdminClient();
  const quota = await checkQuota(admin, g.userId, batchSize, new Date());
  if (quota) return quota;

  await sweepOrphanUploads(admin, g.userId);
  const uploads: { path: string; token: string }[] = [];
  for (const file of parsed.data) {
    const ext = Object.entries(AUDIO_TYPES).find(([e, type]) => e === extensionOf(file.name) && type === file.contentType)?.[0] ?? "ogg";
    const path = recordingPath(g.userId, randomUUID(), ext);
    const { data, error } = await admin.storage.from(RECORDINGS_BUCKET).createSignedUploadUrl(path);
    if (error || !data) {
      console.error(`[recording] signed upload url failed: ${error?.message.slice(0, 120) ?? "no data"}`);
      return { status: "error", code: "failed", message: "We couldn't prepare the upload. Try again. No credit was used." };
    }
    uploads.push({ path, token: data.token });
  }
  return { status: "ok", uploads };
}

const UploadItemSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("recording"),
    name: z.string().min(1).max(255),
    path: z.string().max(300),
    seconds: z.number().min(MIN_RECORDING_SECONDS).max(MAX_RECORDING_SECONDS + 5),
  }),
  z.object({
    kind: z.literal("transcript"),
    name: z.string().min(1).max(255),
    transcript: z
      .string()
      .trim()
      .min(TRANSCRIPT_MIN_CHARS, "too short")
      .max(TRANSCRIPT_MAX_CHARS + 1000),
  }),
]);

export type UploadItem = z.input<typeof UploadItemSchema>;

export type CreateUploadsInput = {
  title: string;
  prospectCompany: string;
  dealContext: string;
  items: UploadItem[];
};

function itemTitle(shared: string | null, name: string, count: number): string {
  const fromFile = titleFromFileName(name);
  if (!shared) return fromFile;
  if (count === 1) return shared;
  return `${shared} — ${fromFile}`.slice(0, TITLE_MAX_CHARS).trim();
}

/**
 * Step 2: one analysis per file. Checks quota for the whole batch, inserts
 * every row, then (after the response) starts each recording's transcription
 * and each transcript file's analysis. Recordings are analyzed when their
 * transcript arrives (webhook or the report page's status check). Each file
 * uses one credit when its analysis completes; failures use none.
 */
export async function createUploadedAnalyses(input: CreateUploadsInput): Promise<CreateAnalysisState> {
  const hasRecordings = Array.isArray(input?.items) && input.items.some((i) => i?.kind === "recording");
  const g = await gate({ recordings: hasRecordings });
  if ("status" in g) return g;

  const details = DetailsSchema.safeParse({
    title: input.title ?? "",
    prospectCompany: input.prospectCompany ?? "",
    dealContext: input.dealContext ?? "",
  });
  if (!details.success) return fieldErrorsOf(details.error);
  const items = z.array(UploadItemSchema).min(1).max(MAX_FILES_PER_BATCH).safeParse(input.items);
  if (!items.success) {
    const short = items.error.issues.some((i) => i.message === "too short");
    return {
      status: "error",
      code: "invalid",
      message: short
        ? `A transcript file is too short to analyze. Each needs at least ${TRANSCRIPT_MIN_CHARS} characters.`
        : `Upload between 1 and ${MAX_FILES_PER_BATCH} files.`,
    };
  }
  const { title, prospectCompany, dealContext } = details.data;
  const userId = g.userId;
  const admin = createAdminClient();

  // Every recording must be this user's own, freshly uploaded file.
  for (const item of items.data) {
    if (item.kind !== "recording") continue;
    if (!isOwnRecordingPath(item.path, userId)) {
      return { status: "error", code: "invalid", message: "An upload couldn't be verified. Upload the files again." };
    }
    const { data: info, error } = await admin.storage.from(RECORDINGS_BUCKET).info(item.path);
    if (error || !info || (typeof info.size === "number" && info.size > STORAGE_MAX_BYTES)) {
      return { status: "error", code: "failed", message: `“${item.name}” didn't finish uploading. Upload it again. No credit was used.` };
    }
  }

  const at = new Date();
  const quota = await checkQuota(admin, userId, items.data.length, at);
  if (quota) return quota;

  const batchId = randomUUID();
  const rows = items.data.map((item) => {
    const base = {
      user_id: userId,
      title: itemTitle(title, item.name, items.data.length),
      prospect_company: prospectCompany,
      deal_context: dealContext,
      status: "processing",
      prompt_version: PROMPT_VERSION,
      source_name: item.name.slice(0, 255),
      batch_id: batchId,
    };
    if (item.kind === "recording") {
      return {
        ...base,
        source: "recording",
        transcript: null,
        processing_stage: "transcribing",
        recording_path: item.path,
        recording_seconds: Math.round(item.seconds),
      };
    }
    const { text, truncated } = truncateTranscript(item.transcript);
    return {
      ...base,
      source: "file",
      transcript: text,
      transcript_truncated: truncated,
      processing_stage: "analyzing",
      analysis_started_at: at.toISOString(),
    };
  });

  const { data: inserted, error: insertError } = await admin
    .from("analyses")
    .insert(rows)
    .select("id, created_at, title, source, transcript, recording_path");
  if (insertError || !inserted?.length) {
    console.error(`[analysis] batch insert failed code=${insertError?.code ?? "n/a"}`);
    return { status: "error", code: "failed", message: "We couldn't start the analyses. Try again. No credit was used." };
  }

  after(() =>
    Promise.all(
      inserted.map((row) =>
        row.source === "recording"
          ? startTranscription(admin, { id: row.id as string, userId, recordingPath: row.recording_path as string })
          : runAndStore(admin, {
              id: row.id as string,
              userId,
              createdAt: row.created_at as string,
              title: row.title as string,
              prospectCompany,
              dealContext,
              transcript: row.transcript as string,
            })
      )
    )
  );

  redirect(inserted.length === 1 ? `/analyses/${inserted[0].id}` : "/analyses");
}

export type DeleteAnalysisState = { status: "idle" } | { status: "error"; message: string };

/** Deletes one of the viewer's analyses. RLS limits the delete to their own rows. */
export async function deleteAnalysis(id: string, redirectTo?: string): Promise<DeleteAnalysisState> {
  if (isPreviewMode()) return { status: "error", message: "Sample analyses can't be deleted in preview." };
  const user = await getAuthUser();
  if (!user) return { status: "error", message: "Your session has expired. Sign in again." };

  const supabase = await createClient();
  const { error, count } = await supabase.from("analyses").delete({ count: "exact" }).eq("id", id);
  if (error || !count) return { status: "error", message: "That analysis couldn't be deleted." };

  if (redirectTo) redirect(redirectTo);
  return { status: "idle" };
}
