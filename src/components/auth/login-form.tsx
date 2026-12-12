"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { signIn } from "@/app/actions/auth";
import { AuthNotConnected } from "@/components/auth/auth-not-connected";
import { FormAlert } from "@/components/auth/form-alert";
import { FormField, PasswordField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { useAuthForm } from "@/hooks/use-auth-form";
import { validateEmail, validatePassword } from "@/lib/validation";

const validators = {
  email: (v: string) => validateEmail(v),
  password: (v: string) => validatePassword(v),
};

export function LoginForm({ preview }: { preview: boolean }) {
  const next = useSearchParams().get("next") ?? "";
  const form = useAuthForm({
    action: signIn,
    validators,
    initialValues: { email: "", password: "" },
    preview,
  });

  return (
    <form noValidate onSubmit={form.onSubmit} className="grid gap-4">
      {form.notConnected && <AuthNotConnected action="Sign-in" />}
      {form.formError && <FormAlert variant="destructive" title={form.formError} />}
      <input type="hidden" name="next" value={next} />
      <FormField
        label="Email"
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
        autoComplete="current-password"
        value={form.values.password}
        onChange={(e) => form.change("password", e.target.value)}
        onBlur={() => form.blur("password")}
        error={form.errorFor("password")}
        disabled={form.pending}
        labelAction={
          <Link
            href="/forgot-password"
            className="rounded-badge text-meta text-brand-text underline-offset-4 outline-hidden hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Forgot password?
          </Link>
        }
      />
      <Button type="submit" size="lg" className="mt-2 w-full" loading={form.pending}>
        {form.pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
