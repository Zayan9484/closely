import "server-only";

import { io } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type AuthUser = { id: string; email: string };

/**
 * Verifies the current user on the server. `getClaims()` checks the JWT
 * signature (locally with asymmetric signing keys, otherwise via the Auth
 * server), so a forged cookie is rejected. Never use `getSession()` for this.
 */
export async function getAuthUser(): Promise<AuthUser | null> {
  // Verifying a session compares the token's expiry with the current time
  // (Date.now() inside Supabase), so it must run at request time, never in a
  // prerendered shell. io() suspends during prerendering and resolves
  // immediately during a request and in Server Actions.
  await io();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  return { id: claims.sub, email: claims.email ?? "" };
}

/** Like getAuthUser(), but redirects to /login when there's no verified user. */
export async function requireUser(nextPath?: string): Promise<AuthUser> {
  const user = await getAuthUser();
  if (!user) redirect(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login");
  return user;
}
