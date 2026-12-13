"use client";

import Link from "next/link";

import { signUp } from "@/app/actions/auth";
import { AuthNotConnected } from "@/components/auth/auth-not-connected";
import { FormAlert } from "@/components/auth/form-alert";
import { FormField, PasswordField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { useAuthForm } from "@/hooks/use-auth-form";
import { PASSWORD_MIN_LENGTH, validateEmail, validateName, validatePassword } from "@/lib/validation";

const validators = {
  name: (v: string) => validateName(v),
  email: (v: string) => validateEmail(v),
  password: (v: string) => validatePassword(v, { forSignup: true }),
};

export function SignupForm({ preview }: { preview: boolean }) {
  const form = useAuthForm({
    action: signUp,
    validators,
    initialValues: { name: "", email: "", password: "" },
    preview,
  });

  if (form.state.status === "check-email") {
    return (
      <FormAlert variant="success" title="Check your email to confirm your account">
        We sent a confirmation link to <span className="text-foreground">{form.state.email}</span>. Open
        it to finish creating your account. It can take a minute to arrive; check your spam folder too.
      </FormAlert>
    );
  }

  return (
    <form noValidate onSubmit={form.onSubmit} className="grid gap-4">
      {form.notConnected && <AuthNotConnected action="Account creation" />}
      {form.formError && <FormAlert variant="destructive" title={form.formError} />}
      <FormField
        label="Full name"
        name="name"
        autoComplete="name"
        placeholder="Alex Morgan"
        value={form.values.name}
        onChange={(e) => form.change("name", e.target.value)}
        onBlur={() => form.blur("name")}
        error={form.errorFor("name")}
        disabled={form.pending}
      />
      <FormField
        label="Work email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@company.com"
        value={form.values.email}
        onChange={(e) => form.change("email", e.target.value)}
        onBlur={() => form.blur("email")}
        error={form.errorFor("email")}
        disabled={form.pending}
      />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="new-password"
        value={form.values.password}
        onChange={(e) => form.change("password", e.target.value)}
        onBlur={() => form.blur("password")}
        error={form.errorFor("password")}
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        disabled={form.pending}
      />
      <Button type="submit" size="lg" className="mt-2 w-full" loading={form.pending}>
        {form.pending ? "Creating account…" : "Create account"}
      </Button>
      <p className="text-center text-caption text-muted-foreground">
        By creating an account you agree to the{" "}
        <Link href="/terms" className="text-brand-text underline-offset-4 hover:underline">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="text-brand-text underline-offset-4 hover:underline">
          Privacy policy
        </Link>
        .
      </p>
    </form>
  );
}
