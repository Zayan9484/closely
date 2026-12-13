import "server-only";

import { createClient } from "@supabase/supabase-js";

import { requireSupabasePublicEnv } from "@/lib/supabase/env";

/**
 * Re-checks the signed-in user's password before a billing action that
 * charges their saved payment method ("sudo mode").
 *
 * It signs in with a throwaway client that never touches the user's cookies,
 * checks the account is the same user, then revokes that one temporary
 * session (scope "local"), leaving the user's real sessions alone.
 */
export async function verifyPassword(userId: string, email: string, password: string): Promise<boolean> {
  if (!email || !password) return false;
  const { url, publishableKey } = requireSupabasePublicEnv();
  const client = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.session) return false;
  const sameUser = data.user?.id === userId;
  // Only this temporary session. The default ("global") would sign the user out everywhere.
  const { error: signOutError } = await client.auth.signOut({ scope: "local" });
  if (signOutError) console.warn(`[billing] temporary re-check session not revoked (${signOutError.code ?? signOutError.name})`);
  return sameUser;
}
