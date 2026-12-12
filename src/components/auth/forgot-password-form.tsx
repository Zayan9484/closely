"use client";

import { useState } from "react";

import { AuthNotConnected } from "@/components/auth/auth-not-connected";
import { FormField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { validateEmail } from "@/lib/validation";

export function ForgotPasswordForm() {
  const [error, setError] = useState<string>();
  const [submitted, setSubmitted] = useState(false);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const err = validateEmail(String(data.get("email") ?? ""));
    setError(err);
    setSubmitted(!err);
  }

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-5">
      {submitted && <AuthNotConnected action="Password reset" />}
      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@company.com"
        error={error}
        autoFocus
      />
      <Button type="submit" size="lg" className="h-10 w-full">
        Send reset link
      </Button>
    </form>
  );
}
