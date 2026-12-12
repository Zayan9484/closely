import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth/auth-card";
import { FormAlert } from "@/components/auth/form-alert";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { getAuthUser } from "@/lib/auth";
import { isPreviewMode } from "@/lib/preview";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Choose a new password" description="Pick a password you haven't used for this account.">
      <Suspense fallback={<div className="h-56" aria-hidden="true" />}>
        <ResetPasswordContent />
      </Suspense>
    </AuthCard>
  );
}

async function ResetPasswordContent() {
  // The recovery link signs the user in via /auth/confirm; without a verified
  // session there's nothing to reset.
  const user = isPreviewMode() ? null : await getAuthUser();
  if (!user) {
    return (
      <div className="grid gap-5">
        <FormAlert variant="warning" title="This reset link has expired or was already used">
          Request a new link and open it from the same browser.
        </FormAlert>
        <Link
          href="/forgot-password"
          className="text-center text-label text-brand-text underline-offset-4 hover:underline"
        >
          Send a new reset link
        </Link>
      </div>
    );
  }
  return <ResetPasswordForm />;
}
