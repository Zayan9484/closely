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
      title="Sign in to CallProof"
      description="Review your conversations and evidence-backed reports."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-medium text-primary underline-offset-4 hover:underline">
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
