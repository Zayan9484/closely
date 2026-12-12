/** Where users land after signing in when no (valid) `next` is given. */
export const DEFAULT_AFTER_LOGIN = "/dashboard";

const PLACEHOLDER_ORIGIN = "http://callproof.invalid";

/**
 * Turns an untrusted `next` value into a same-origin relative path.
 *
 * Accepts relative paths ("/analyses/123?x=1") and, when `allowedOrigin` is
 * given, absolute URLs on that origin (Supabase email templates pass
 * `{{ .RedirectTo }}` as a full URL). Anything else, including
 * protocol-relative ("//evil.com"), backslash tricks ("/\\evil.com") and
 * other schemes, falls back to `fallback`.
 */
export function safeRedirectPath(
  next: string | null | undefined,
  { allowedOrigin, fallback = DEFAULT_AFTER_LOGIN }: { allowedOrigin?: string; fallback?: string } = {}
): string {
  if (!next) return fallback;
  const value = next.trim();
  if (!value) return fallback;

  const isRelative = value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\");
  // Anything that isn't a rooted path must be a full http(s) URL; bare
  // strings like "evil.com" or "dashboard" are rejected outright.
  if (!isRelative && !/^https?:\/\//i.test(value)) return fallback;
  const base = allowedOrigin ?? PLACEHOLDER_ORIGIN;

  let url: URL;
  try {
    url = new URL(value, base);
  } catch {
    return fallback;
  }

  const sameOrigin = url.origin === new URL(base).origin;
  if (!sameOrigin) return fallback;
  if (!isRelative && !allowedOrigin) return fallback;

  const path = `${url.pathname}${url.search}${url.hash}`;
  // Never bounce back into the auth handlers themselves.
  if (path.startsWith("/auth/")) return fallback;
  return path;
}
