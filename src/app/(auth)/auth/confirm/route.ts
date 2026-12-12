import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { isPreviewMode } from "@/lib/preview";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";

const OTP_TYPES: EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

/**
 * Email link handler (confirm sign-up, password recovery). Supabase email
 * templates link here with `token_hash`, `type` and `next`; verifying the
 * token sets the session cookie, then we redirect to a sanitized `next`.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const fail = (reason: string) => {
    const url = new URL("/auth/error", origin);
    url.searchParams.set("reason", reason);
    url.searchParams.set("type", type === "recovery" ? "recovery" : "signup");
    return noStore(NextResponse.redirect(url));
  };

  if (isPreviewMode()) return fail("not-configured");
  if (!tokenHash || !type || !OTP_TYPES.includes(type)) return fail("invalid");

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) return fail("expired");

  const fallback = type === "recovery" ? "/reset-password" : "/dashboard";
  const next = safeRedirectPath(searchParams.get("next"), { allowedOrigin: origin, fallback });
  // A recovery link must always land on the reset form.
  const destination = type === "recovery" ? "/reset-password" : next;
  return noStore(NextResponse.redirect(new URL(destination, origin)));
}

/** Responses that set auth cookies must never be cached. */
function noStore(response: NextResponse) {
  response.headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate, max-age=0");
  response.headers.set("Expires", "0");
  response.headers.set("Pragma", "no-cache");
  return response;
}
