"use server";

import { randomUUID } from "node:crypto";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";

import { PROMPT_VERSION } from "@/lib/ai/schema";
import { checkQuota, gate } from "@/lib/analysis-gate";
import { runAndStore } from "@/lib/analysis-runner";
import { getAuthUser } from "@/lib/auth";
import { encryptSecret, IntegrationKeyError, isEncryptionConfigured } from "@/lib/integrations/crypto";
import { RetellError, verifyApiKey } from "@/lib/integrations/retell";
import { MAX_CALLS_PER_RUN, retellAnalysisNames } from "@/lib/integrations/retell-calls";
import { loadRetellKey, syncRetellCalls } from "@/lib/integrations/sync";
import { isPreviewMode } from "@/lib/preview";
import { createAdminClient } from "@/lib/supabase/admin";
import { TRANSCRIPT_MIN_CHARS } from "@/lib/transcript";
import { truncateTranscript } from "@/lib/transcript-files";
import { effectiveStatus } from "@/lib/usage";

/**
 * Retell AI: connect (API key, verified then stored encrypted), sync (import
 * call transcripts; never analyzes), disconnect, and analyze selected calls.
 * Every write uses the secret key, scoped to the verified user's id. The API
 * key is never returned, logged or shown again.
 */

export type IntegrationState = { status: "idle" } | { status: "ok"; message: string } | { status: "error"; message: string };

async function integrationGate(): Promise<{ userId: string } | { status: "error"; message: string }> {
  if (isPreviewMode()) return { status: "error", message: "Integrations aren't available in preview. Nothing was sent or stored." };
  const user = await getAuthUser();
  if (!user) return { status: "error", message: "Your session has expired. Sign in again to continue." };
  if (!process.env.SUPABASE_SECRET_KEY || !isEncryptionConfigured()) {
    console.error(
      `[integrations] not configured: ${!process.env.SUPABASE_SECRET_KEY ? "SUPABASE_SECRET_KEY" : "INTEGRATIONS_ENCRYPTION_KEY"} is not set`
    );
    return { status: "error", message: "Integrations aren't configured on this server yet." };
  }
  return { userId: user.id };
}

function retellMessage(err: unknown, during: "connect" | "sync"): string {
  if (err instanceof IntegrationKeyError) return "Your Retell connection needs to be set up again. Disconnect, then connect with your API key.";
  if (err instanceof RetellError) {
    switch (err.code) {
      case "unauthorized":
        return during === "connect"
          ? "Retell didn't accept this API key. Check that you copied all of it."
          : "Retell no longer accepts your API key. Disconnect, then connect with a new key.";
      case "forbidden":
        return "This API key can't read call history. Create a key with History → Read.";
      case "rate_limited":
        return "Retell is limiting requests right now. Try again in a minute.";
      case "unavailable":
        return "We couldn't reach Retell. Try again in a minute.";
      default:
        return "Retell returned something we couldn't read. Try again.";
    }
  }
  return "Something went wrong. Try again.";
}

function logError(where: string, err: unknown) {
  // Codes only: never the key, request bodies or transcripts.
  const detail =
    err instanceof RetellError || err instanceof IntegrationKeyError ? err.message : `error=${(err as Error)?.name ?? "unknown"} ${String((err as Error)?.message ?? "").slice(0, 120)}`;
  console.error(`[integrations] ${where} failed ${detail}`);
}

const ApiKeySchema = z
  .string()
  .trim()
  .min(10, "Paste the whole API key.")
  .max(300, "That doesn't look like a Retell API key.")
  .regex(/^[\x21-\x7e]+$/, "That doesn't look like a Retell API key.");

export async function connectRetell(_prev: IntegrationState, formData: FormData): Promise<IntegrationState> {
  const g = await integrationGate();
  if ("status" in g) return g;
  const parsed = ApiKeySchema.safeParse(formData.get("apiKey") ?? "");
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Paste your Retell API key." };
  const apiKey = parsed.data;

  try {
    await verifyApiKey(apiKey);
  } catch (err) {
    logError("connect verify", err);
    return { status: "error", message: retellMessage(err, "connect") };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("integrations").upsert(
    {
      user_id: g.userId,
      provider: "retell",
      encrypted_key: encryptSecret(apiKey, g.userId),
      connected_at: new Date().toISOString(),
      last_synced_at: null,
      last_sync_count: null,
    },
    { onConflict: "user_id,provider" }
  );
  if (error) {
    console.error(`[integrations] connect save failed code=${error.code ?? "n/a"}`);
    return { status: "error", message: "We couldn't save the connection. Try again." };
  }
  revalidatePath("/integrations");
  revalidatePath("/calls");
  return { status: "ok", message: "Retell is connected." };
}

export type SyncState =
  | { status: "idle" }
  | { status: "ok"; imported: number; skipped: number; more: boolean }
  | { status: "error"; message: string };

export async function syncRetell(): Promise<SyncState> {
  const g = await integrationGate();
  if ("status" in g) return g;
  const admin = createAdminClient();
  try {
    const apiKey = await loadRetellKey(admin, g.userId);
    if (!apiKey) return { status: "error", message: "Connect Retell first." };
    const outcome = await syncRetellCalls(admin, g.userId, apiKey);
    revalidatePath("/calls");
    revalidatePath("/integrations");
    return { status: "ok", ...outcome };
  } catch (err) {
    logError("sync", err);
    return { status: "error", message: retellMessage(err, "sync") };
  }
}

export async function disconnectRetell(opts: { deleteCalls: boolean }): Promise<IntegrationState> {
  const g = await integrationGate();
  if ("status" in g) return g;
  const admin = createAdminClient();
  const { error } = await admin.from("integrations").delete().eq("user_id", g.userId).eq("provider", "retell");
  if (error) return { status: "error", message: "We couldn't disconnect Retell. Try again." };
  if (opts?.deleteCalls === true) {
    // Reports already created from these calls stay in Analyses.
    const { error: callsError } = await admin.from("imported_calls").delete().eq("user_id", g.userId).eq("provider", "retell");
    if (callsError) console.error(`[integrations] imported call delete failed code=${callsError.code ?? "n/a"}`);
  }
  revalidatePath("/integrations");
  revalidatePath("/calls");
  return { status: "ok", message: opts?.deleteCalls ? "Retell is disconnected and imported calls were deleted." : "Retell is disconnected." };
}

export type AnalyzeCallsState = { status: "idle" } | { status: "ok"; started: number; message: string } | { status: "error"; message: string };

type CallForAnalysis = {
  id: string;
  agent_name: string | null;
  started_at: string;
  duration_seconds: number | null;
  transcript: string;
  analysis_id: string | null;
  analysis: { status: string; created_at: string; processing_stage: string | null; analysis_started_at: string | null } | null;
};

/**
 * Starts one analysis per selected call (source 'retell'). Calls that are
 * already analyzing or analyzed are left alone; failed ones run again.
 * Quota is checked for the whole selection first. Each analysis uses one
 * credit when it completes; failures use none.
 */
export async function analyzeImportedCalls(ids: string[]): Promise<AnalyzeCallsState> {
  const g = await gate();
  if ("status" in g) return { status: "error", message: g.message };
  const parsed = z.array(z.uuid()).min(1).max(MAX_CALLS_PER_RUN).safeParse(ids);
  if (!parsed.success) return { status: "error", message: `Select between 1 and ${MAX_CALLS_PER_RUN} calls.` };
  const userId = g.userId;
  const admin = createAdminClient();
  const at = new Date();

  const { data, error } = await admin
    .from("imported_calls")
    .select("id, agent_name, started_at, duration_seconds, transcript, analysis_id, analysis:analyses(status, created_at, processing_stage, analysis_started_at)")
    .eq("user_id", userId)
    .in("id", [...new Set(parsed.data)]);
  if (error) return { status: "error", message: "We couldn't load those calls. Try again." };
  const calls = (data ?? []) as unknown as CallForAnalysis[];
  if (!calls.length) return { status: "error", message: "Those calls weren't found. Sync and try again." };

  const runnable = calls.filter((c) => !c.analysis || effectiveStatus(c.analysis, at) === "failed");
  const tooShort = runnable.filter((c) => c.transcript.trim().length < TRANSCRIPT_MIN_CHARS);
  const eligible = runnable.filter((c) => c.transcript.trim().length >= TRANSCRIPT_MIN_CHARS);
  if (!eligible.length) {
    return {
      status: "error",
      message: tooShort.length
        ? "These calls are too short to analyze. A call needs a few exchanges of conversation."
        : "These calls are already analyzed or analyzing.",
    };
  }

  const quota = await checkQuota(admin, userId, eligible.length, at, "calls");
  if (quota) return { status: "error", message: quota.message };

  const batchId = randomUUID();
  const prepared = eligible.map((c) => {
    const names = retellAnalysisNames({ agentName: c.agent_name, startedAt: c.started_at });
    const { text, truncated } = truncateTranscript(c.transcript.trim());
    return { call: c, names, text, truncated };
  });
  const { data: inserted, error: insertError } = await admin
    .from("analyses")
    .insert(
      prepared.map((p) => ({
        user_id: userId,
        title: p.names.title,
        transcript: p.text,
        transcript_truncated: p.truncated,
        status: "processing",
        processing_stage: "analyzing",
        analysis_started_at: at.toISOString(),
        prompt_version: PROMPT_VERSION,
        source: "retell",
        source_name: p.names.sourceName,
        batch_id: batchId,
        ...(p.call.duration_seconds !== null ? { recording_seconds: p.call.duration_seconds } : {}),
      }))
    )
    .select("id, created_at, title, transcript");
  if (insertError || !inserted || inserted.length !== prepared.length) {
    console.error(`[integrations] analysis insert failed code=${insertError?.code ?? "n/a"}`);
    if (inserted?.length) await admin.from("analyses").delete().in("id", inserted.map((r) => r.id as string)).eq("user_id", userId);
    return { status: "error", message: "We couldn't start the analyses. Try again. No credit was used." };
  }

  // Link each call to its new analysis, only if nobody else linked it meanwhile
  // (two clicks at once): the loser's analysis is deleted before it runs.
  const jobs: { id: string; createdAt: string; title: string; transcript: string }[] = [];
  await Promise.all(
    prepared.map(async (p, i) => {
      const row = inserted[i];
      let link = admin.from("imported_calls").update({ analysis_id: row.id }).eq("id", p.call.id).eq("user_id", userId);
      link = p.call.analysis_id ? link.eq("analysis_id", p.call.analysis_id) : link.is("analysis_id", null);
      const { data: linked } = await link.select("id");
      if (linked?.length) {
        jobs.push({ id: row.id as string, createdAt: row.created_at as string, title: row.title as string, transcript: row.transcript as string });
      } else {
        await admin.from("analyses").delete().eq("id", row.id).eq("user_id", userId);
      }
    })
  );
  if (!jobs.length) return { status: "error", message: "These calls are already being analyzed." };

  after(() =>
    Promise.all(
      jobs.map((j) =>
        runAndStore(admin, { id: j.id, userId, createdAt: j.createdAt, title: j.title, prospectCompany: null, dealContext: null, transcript: j.transcript })
      )
    )
  );

  revalidatePath("/calls");
  if (jobs.length === 1 && calls.length === 1) redirect(`/analyses/${jobs[0].id}`);
  const skipped = calls.length - jobs.length;
  return {
    status: "ok",
    started: jobs.length,
    message: `Analyzing ${jobs.length} ${jobs.length === 1 ? "call" : "calls"}.${skipped ? ` ${skipped} skipped (already analyzed or too short).` : ""}`,
  };
}
