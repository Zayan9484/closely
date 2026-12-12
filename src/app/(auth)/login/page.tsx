import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";
import { isPreviewMode } from "@/lib/preview";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthCard
      title="Sign in to Closely"
      description="Pick up where you left off."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="rounded-badge text-label text-brand-text underline-offset-4 outline-hidden hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring">
            Create one
          </Link>
        </>
      }
    >
      {/* LoginForm reads ?next= from the URL, which is request-time data. */}
      <Suspense fallback={<div className="h-64" aria-hidden="true" />}>
        <LoginForm preview={isPreviewMode()} />
      </Suspense>
    </AuthCard>
  );
}
