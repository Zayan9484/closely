import { after } from "next/server";

import { advanceTranscription } from "@/lib/analysis-runner";
import { getAuthUser } from "@/lib/auth";
import { isPreviewMode } from "@/lib/preview";
import { createAdminClient } from "@/lib/supabase/admin";
import { isTranscriptionConfigured } from "@/lib/transcription/assemblyai";

/**
 * POST /api/analyses/:id/sync — the report page calls this every few seconds
 * while a recording is being transcribed. It checks the transcription with
 * AssemblyAI and, once it's ready, starts the analysis (in after(), within
 * this route's 300 s). It's the fallback when the webhook can't reach the
 * app (local development) or is delayed; the row claim in
 * advanceTranscription makes the two safe to race. Only the signed-in owner
 * can trigger it.
 */
export const maxDuration = 300;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(_request: Request, ctx: RouteContext<"/api/analyses/[id]/sync">) {
  const { id } = await ctx.params;
  if (isPreviewMode() || !isTranscriptionConfigured() || !process.env.SUPABASE_SECRET_KEY) {
    return Response.json({ error: "not_configured" }, { status: 503 });
  }
  if (!UUID.test(id)) return Response.json({ error: "not_found" }, { status: 404 });
  const user = await getAuthUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  const userId = user.id;

  after(async () => {
    try {
      await advanceTranscription(createAdminClient(), { id, userId });
    } catch (err) {
      console.error(`[recording ${id}] status check failed error=${(err as Error)?.name ?? "unknown"}`);
    }
  });
  return Response.json({ result: "checking" });
}
