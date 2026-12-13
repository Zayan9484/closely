import { sweepAllOrphanUploads } from "@/lib/analysis-runner";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/cron/cleanup-recordings — daily Vercel Cron (vercel.json, 03:00
 * UTC; Hobby allows one run a day). Deletes uploaded recordings older than
 * 3 hours that are still in storage: uploads never submitted, or left behind
 * when a function was cut off. Normal runs delete each recording as soon as
 * it's transcribed. Vercel sends `Authorization: Bearer $CRON_SECRET`.
 */
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || !process.env.SUPABASE_SECRET_KEY) return Response.json({ error: "not_configured" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const folders = await sweepAllOrphanUploads(createAdminClient());
    console.info(`[recording] cleanup checked ${folders} folders`);
    return Response.json({ result: "ok", folders });
  } catch (err) {
    console.error(`[recording] cleanup failed error=${(err as Error)?.name ?? "unknown"}`);
    return Response.json({ error: "failed" }, { status: 500 });
  }
}
