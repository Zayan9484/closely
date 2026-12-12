/**
 * Public Supabase configuration. Both values are safe to expose to the
 * browser; Row Level Security protects the data.
 *
 * Referenced as `process.env.NEXT_PUBLIC_*` literals so Next.js can inline
 * them into client bundles at build time.
 */
export function getSupabasePublicEnv(): { url: string; publishableKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) return null;
  return { url, publishableKey };
}

export function requireSupabasePublicEnv(): { url: string; publishableKey: string } {
  const env = getSupabasePublicEnv();
  if (!env) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (see .env.example)."
    );
  }
  return env;
}

/** Public base URL of the app, used to build email redirect links. */
export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}
