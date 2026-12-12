import "server-only";

import { createClient } from "@supabase/supabase-js";

import { requireSupabasePublicEnv } from "@/lib/supabase/env";

/**
 * Privileged Supabase client using the secret key. It BYPASSES Row Level
 * Security, so:
 * - only use it after verifying the user on the server, and
 * - always scope queries by that verified user's id.
 * Never import this from a Client Component.
 */
export function createAdminClient() {
  const { url } = requireSupabasePublicEnv();
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("SUPABASE_SECRET_KEY is not set. Add it to .env.local (server only, see .env.example).");
  }
  return createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
