"use client";

import Link from "next/link";
import { useState } from "react";

import { AuthNotConnected } from "@/components/auth/auth-not-connected";
import { FormField, PasswordField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { validateEmail, validatePassword } from "@/lib/validation";

type Errors = { email?: string; password?: string };

export function LoginForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const next: Errors = {
      email: validateEmail(String(data.get("email") ?? "")),
      password: validatePassword(String(data.get("password") ?? "")),
    };
    setErrors(next);
    setSubmitted(!next.email && !next.password);
  }

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-5">
      {submitted && <AuthNotConnected action="Sign-in" />}
      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@company.com"
        error={errors.email}
        autoFocus
      />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="current-password"
        error={errors.password}
        labelAction={
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Forgot password?
          </Link>
        }
      />
      <Button type="submit" size="lg" className="mt-1 h-10 w-full">
        Log in
      </Button>
    </form>
  );
}
