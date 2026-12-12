import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth/auth-card";
import { FormAlert } from "@/components/auth/form-alert";
import { ResendLinkForm } from "@/components/auth/resend-link-form";

export const metadata: Metadata = { title: "Link problem", robots: { index: false } };

export default function AuthErrorPage({ searchParams }: PageProps<"/auth/error">) {
  return (
    <AuthCard
      title="This link didn't work"
      description="Email links expire after a while and can only be used once."
      footer={
        <Link href="/login" className="rounded-badge text-label text-brand-text underline-offset-4 outline-hidden hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring">
          Back to sign in
        </Link>
      }
    >
      <Suspense fallback={<div className="h-48" aria-hidden="true" />}>
        <AuthErrorContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function AuthErrorContent({ searchParams }: { searchParams: PageProps<"/auth/error">["searchParams"] }) {
  const params = await searchParams;
  const type = params.type === "recovery" ? "recovery" : "signup";

  if (params.reason === "not-configured") {
    return (
      <FormAlert variant="warning" title="Authentication isn't configured">
        This deployment is running in preview mode, so email links can&apos;t be verified.
      </FormAlert>
    );
  }

  return (
    <div className="grid gap-5">
      <p className="text-body text-muted-foreground">
        {type === "recovery"
          ? "Enter your email and we'll send a new password reset link."
          : "Enter your email and we'll send a new confirmation link."}
      </p>
      <ResendLinkForm type={type} />
    </div>
  );
}
