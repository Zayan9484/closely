"use client";

import { requestPasswordReset } from "@/app/actions/auth";
import { AuthNotConnected } from "@/components/auth/auth-not-connected";
import { FormAlert } from "@/components/auth/form-alert";
import { FormField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { useAuthForm } from "@/hooks/use-auth-form";
import { validateEmail } from "@/lib/validation";

const validators = { email: (v: string) => validateEmail(v) };

export function ForgotPasswordForm({ preview }: { preview: boolean }) {
  const form = useAuthForm({
    action: requestPasswordReset,
    validators,
    initialValues: { email: "" },
    preview,
  });

  if (form.state.status === "link-sent") {
    return (
      <FormAlert variant="success" title="Check your email">
        If an account exists for <span className="font-medium text-foreground">{form.values.email}</span>, we&apos;ve
        sent a link to reset your password. The link expires after a short time.
      </FormAlert>
    );
  }

  return (
    <form noValidate onSubmit={form.onSubmit} className="grid gap-5">
      {form.notConnected && <AuthNotConnected action="Password reset" />}
      {form.formError && <FormAlert variant="destructive" title={form.formError} />}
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
      <Button type="submit" size="lg" className="w-full" loading={form.pending}>
        {form.pending ? "Sending…" : "Send reset link"}
      </Button>
    </form>
  );
}
