import type { Metadata } from "next";
import Link from "next/link";

import { AuthHeader } from "@/components/auth/auth-header";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <>
      <AuthHeader title="Welcome back" description="Log in to review your conversations and reports." />
      <LoginForm />
      <p className="mt-8 text-center text-sm text-muted-foreground">
        New to CallProof?{" "}
        <Link href="/signup" className="font-medium text-foreground hover:underline">
          Create a free account
        </Link>
      </p>
    </>
  );
}
