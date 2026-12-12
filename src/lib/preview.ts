import { getSupabasePublicEnv } from "@/lib/supabase/env";

/**
 * The single switch between preview mode (sample data, nothing connected)
 * and real mode. Every preview-aware code path must call this helper rather
 * than checking for itself.
 *
 * Real mode turns on automatically when both public Supabase env vars are
 * set; otherwise the app falls back to preview. Restart the dev server (or
 * rebuild) after changing them.
 */
export function isPreviewMode(): boolean {
  return getSupabasePublicEnv() === null;
}
