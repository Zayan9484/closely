"use client";

import { resendLink } from "@/app/actions/auth";
import { FormAlert } from "@/components/auth/form-alert";
import { FormField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { useAuthForm } from "@/hooks/use-auth-form";
import { validateEmail } from "@/lib/validation";

const validators = { email: (v: string) => validateEmail(v) };

/** "Send a new link" on /auth/error, for expired confirmation or reset links. */
export function ResendLinkForm({ type }: { type: "signup" | "recovery" }) {
  const form = useAuthForm({ action: resendLink, validators, initialValues: { email: "" }, preview: false });

  if (form.state.status === "link-sent") {
    return (
      <FormAlert variant="success" title="Check your email">
        If an account exists for <span className="font-medium text-foreground">{form.values.email}</span>, we&apos;ve
        sent a new link.
      </FormAlert>
    );
  }

  return (
    <form noValidate onSubmit={form.onSubmit} className="grid gap-5">
      {form.formError && <FormAlert variant="destructive" title={form.formError} />}
      <input type="hidden" name="type" value={type} />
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
        {form.pending ? "Sending…" : "Send a new link"}
      </Button>
    </form>
  );
}
