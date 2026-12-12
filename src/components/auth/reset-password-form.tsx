"use client";

import { updatePassword } from "@/app/actions/auth";
import { FormAlert } from "@/components/auth/form-alert";
import { PasswordField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { useAuthForm } from "@/hooks/use-auth-form";
import { PASSWORD_MIN_LENGTH, validatePassword } from "@/lib/validation";

const validators = {
  password: (v: string) => validatePassword(v, { forSignup: true }),
  confirm: (v: string, all: Record<"password" | "confirm", string>) =>
    !v ? "Enter the password again." : v !== all.password ? "Passwords don't match." : undefined,
};

export function ResetPasswordForm() {
  const form = useAuthForm({
    action: updatePassword,
    validators,
    initialValues: { password: "", confirm: "" },
    preview: false,
  });

  return (
    <form noValidate onSubmit={form.onSubmit} className="grid gap-4">
      {form.formError && <FormAlert variant="destructive" title={form.formError} />}
      <PasswordField
        label="New password"
        name="password"
        autoComplete="new-password"
        value={form.values.password}
        onChange={(e) => form.change("password", e.target.value)}
        onBlur={() => form.blur("password")}
        error={form.errorFor("password")}
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        disabled={form.pending}
      />
      <PasswordField
        label="Confirm new password"
        name="confirm"
        autoComplete="new-password"
        value={form.values.confirm}
        onChange={(e) => form.change("confirm", e.target.value)}
        onBlur={() => form.blur("confirm")}
        error={form.errorFor("confirm")}
        disabled={form.pending}
      />
      <Button type="submit" size="lg" className="w-full" loading={form.pending}>
        {form.pending ? "Saving…" : "Set new password"}
      </Button>
    </form>
  );
}
