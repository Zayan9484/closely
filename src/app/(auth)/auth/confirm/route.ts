import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { isPreviewMode } from "@/lib/preview";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";

const OTP_TYPES: EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];
const RESET_PATH = "/reset-password";

/**
 * Email link handler for sign-up confirmation and password recovery.
 *
 * Handles both link formats:
 * - `?code=…` — Supabase's DEFAULT email templates ({{ .ConfirmationURL }})
 *   redirect here after verifying the email, with a PKCE code. We exchange it
 *   for a session. The code verifier cookie was set when the email was
 *   requested, so the link must be opened in the same browser.
 * - `?token_hash=…&type=…` — custom templates (only editable once custom SMTP
 *   is configured). We verify the token with verifyOtp.
 *
 * On success the session cookie is set and the user is redirected to a
 * sanitized `next`. Recovery sessions always land on /reset-password.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const rawNext = searchParams.get("next");
  const next = safeRedirectPath(rawNext, { allowedOrigin: origin });
  const nextIsReset = next === RESET_PATH;

  const fail = (reason: string) => {
    const url = new URL("/auth/error", origin);
    url.searchParams.set("reason", reason);
    url.searchParams.set("type", type === "recovery" || nextIsReset ? "recovery" : "signup");
    return noStore(NextResponse.redirect(url));
  };

  if (isPreviewMode()) return fail("not-configured");
  // Supabase redirects with ?error=… when the link was expired or already used.
  if (searchParams.get("error") || searchParams.get("error_code")) return fail("expired");

  const supabase = await createClient();
  let isRecovery = type === "recovery" || nextIsReset;

  if (code) {
    const flowId = searchParams.get("sb_flow_id");
    const { data, error } = await supabase.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined);
    if (error || !data?.session) return fail("expired");
    // The SDK records whether this PKCE flow started as a password recovery.
    if ((data as { redirectType?: string | null }).redirectType === "recovery") isRecovery = true;
  } else if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (error) return fail("expired");
  } else {
    return fail("invalid");
  }

  const destination = isRecovery ? RESET_PATH : next;
  return noStore(NextResponse.redirect(new URL(destination, origin)));
}

/** Responses that set auth cookies must never be cached. */
function noStore(response: NextResponse) {
  response.headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate, max-age=0");
  response.headers.set("Expires", "0");
  response.headers.set("Pragma", "no-cache");
  return response;
}
