import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthHeader } from "@/components/auth/auth-header";
import { SignupForm } from "@/components/auth/signup-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Create your account" };

function SignupFormSkeleton() {
  return (
    <div className="grid gap-5" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="grid gap-2">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
      <Skeleton className="mt-1 h-10 w-full" />
    </div>
  );
}

export default function SignupPage() {
  return (
    <>
      <AuthHeader
        title="Create your account"
        description="Start with 3 free analyses a month. No credit card required."
      />
      {/* SignupForm reads ?plan= from the URL, which is request-time data. */}
      <Suspense fallback={<SignupFormSkeleton />}>
        <SignupForm />
      </Suspense>
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-foreground hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}
