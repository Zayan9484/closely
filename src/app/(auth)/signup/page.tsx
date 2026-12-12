import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/components/auth/auth-card";
import { SignupForm } from "@/components/auth/signup-form";
import { isPreviewMode } from "@/lib/preview";

export const metadata: Metadata = { title: "Create your account" };

export default function SignupPage() {
  return (
    <AuthCard
      title="Create your account"
      description="Start with 3 free analyses a month. No credit card required."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="rounded-badge text-label text-brand-text underline-offset-4 outline-hidden hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring">
            Sign in
          </Link>
        </>
      }
    >
      <SignupForm preview={isPreviewMode()} />
    </AuthCard>
  );
}
