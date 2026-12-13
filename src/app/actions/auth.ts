"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getAuthUser } from "@/lib/auth";
import { isPreviewMode } from "@/lib/preview";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { getSiteUrl } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { PASSWORD_MIN_LENGTH } from "@/lib/validation";

export type AuthActionState =
  | { status: "idle" }
  | { status: "error"; message: string; fieldErrors?: Record<string, string> }
  | { status: "check-email"; email: string }
  | { status: "link-sent" };

const email = z.string().trim().toLowerCase().max(254).pipe(z.email({ error: "Enter a valid email address." }));
const password = z.string().min(1, "Enter your password.").max(128);
const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters.`)
  .max(128, "Use 128 characters or fewer.");

const NOT_CONFIGURED: AuthActionState = {
  status: "error",
  message: "Sign-in isn't available: authentication hasn't been configured for this deployment.",
};

function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

/** Maps Supabase auth errors to safe, generic copy. Never reveals which field was wrong. */
function authMessage(error: { code?: string; status?: number }): string {
  if (error.status === 429 || error.code?.startsWith("over_")) {
    return "Too many attempts. Wait a few minutes and try again.";
  }
  switch (error.code) {
    case "invalid_credentials":
      return "Email or password is incorrect.";
    case "email_not_confirmed":
      return "Confirm your email address first. Check your inbox for the confirmation link.";
    case "weak_password":
      return "Choose a stronger password.";
    case "same_password":
      return "Choose a password you haven't used for this account.";
    default:
      return "Something went wrong. Try again in a moment.";
  }
}

/**
 * Origin of the current request. Used for absolute same-origin `next` URLs
 * and for email links: a link must come back to the site the user is on,
 * because the PKCE code verifier cookie was set there (a link to another
 * origin, e.g. a stale NEXT_PUBLIC_SITE_URL, can't be exchanged). Supabase
 * only redirects to URLs in its allow-list, so a forged Host can't send the
 * link elsewhere.
 */
async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return host ? `${proto}://${host}` : getSiteUrl();
}

export async function signIn(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  if (isPreviewMode()) return NOT_CONFIGURED;

  const parsed = z.object({ email, password }).safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    // Credential errors are shown as one form-level message.
    return { status: "error", message: authMessage(error) };
  }

  const next = safeRedirectPath(String(formData.get("next") ?? ""), { allowedOrigin: await requestOrigin() });
  redirect(next);
}

export async function signUp(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  if (isPreviewMode()) return NOT_CONFIGURED;

  const parsed = z
    .object({
      name: z.string().trim().min(1, "Enter your name.").max(80, "Use 80 characters or fewer."),
      email,
      password: newPassword,
    })
    .safeParse({ name: formData.get("name"), email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.name },
      // With Supabase's default template, the email link sends the user here
      // with ?code=… (PKCE); /auth/confirm exchanges it for a session.
      emailRedirectTo: `${await requestOrigin()}/auth/confirm?next=/dashboard`,
    },
  });
  if (error && error.code !== "user_already_exists") {
    return { status: "error", message: authMessage(error) };
  }
  // Same response whether or not the address is already registered.
  return { status: "check-email", email: parsed.data.email };
}

export async function requestPasswordReset(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  if (isPreviewMode()) return NOT_CONFIGURED;

  const parsed = z.object({ email }).safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await requestOrigin()}/auth/confirm?next=/reset-password`,
  });
  if (error && (error.status === 429 || error.code?.startsWith("over_"))) {
    return { status: "error", message: authMessage(error) };
  }
  // Don't reveal whether the account exists.
  return { status: "link-sent" };
}

export async function updatePassword(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  if (isPreviewMode()) return NOT_CONFIGURED;

  const user = await getAuthUser();
  if (!user) {
    return { status: "error", message: "Your reset link has expired. Request a new one." };
  }

  const parsed = z
    .object({ password: newPassword, confirm: z.string() })
    .refine((v) => v.password === v.confirm, { error: "Passwords don't match.", path: ["confirm"] })
    .safeParse({ password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { status: "error", message: authMessage(error) };

  redirect("/dashboard");
}

export async function resendLink(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  if (isPreviewMode()) return NOT_CONFIGURED;

  const parsed = z
    .object({ email, type: z.enum(["signup", "recovery"]) })
    .safeParse({ email: formData.get("email"), type: formData.get("type") });
  if (!parsed.success) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { error } =
    parsed.data.type === "recovery"
      ? await supabase.auth.resetPasswordForEmail(parsed.data.email, {
          redirectTo: `${await requestOrigin()}/auth/confirm?next=/reset-password`,
        })
      : await supabase.auth.resend({
          type: "signup",
          email: parsed.data.email,
          options: { emailRedirectTo: `${await requestOrigin()}/auth/confirm?next=/dashboard` },
        });
  if (error && (error.status === 429 || error.code?.startsWith("over_"))) {
    return { status: "error", message: authMessage(error) };
  }
  return { status: "link-sent" };
}

export async function signOut(): Promise<void> {
  if (!isPreviewMode()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect(isPreviewMode() ? "/" : "/login");
}
