"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { AuthNotConnected } from "@/components/auth/auth-not-connected";
import { FormField, PasswordField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { useFormValidation } from "@/hooks/use-form-validation";
import { validateEmail, validatePassword } from "@/lib/validation";

type Field = "email" | "password";
const validators = {
  email: (v: string) => validateEmail(v),
  password: (v: string) => validatePassword(v),
};

export function LoginForm() {
  const [values, setValues] = useState<Record<Field, string>>({ email: "", password: "" });
  const [notConnected, setNotConnected] = useState(false);
  const { errors, onFieldChange, onFieldBlur, validateAll } = useFormValidation<Field>(validators);
  const formRef = useRef<HTMLFormElement>(null);

  function change(name: Field, value: string) {
    const next = { ...values, [name]: value };
    setValues(next);
    onFieldChange(name, value, next);
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const invalid = validateAll(values);
    if (invalid) {
      formRef.current?.querySelector<HTMLInputElement>(`[name="${invalid}"]`)?.focus();
      setNotConnected(false);
      return;
    }
    setNotConnected(true);
  }

  return (
    <form ref={formRef} noValidate onSubmit={onSubmit} className="grid gap-5">
      {notConnected && <AuthNotConnected action="Sign-in" />}
      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@company.com"
        value={values.email}
        onChange={(e) => change("email", e.target.value)}
        onBlur={(e) => onFieldBlur("email", e.target.value, values)}
        error={errors.email}
      />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="current-password"
        value={values.password}
        onChange={(e) => change("password", e.target.value)}
        onBlur={(e) => onFieldBlur("password", e.target.value, values)}
        error={errors.password}
        labelAction={
          <Link
            href="/forgot-password"
            className="rounded-sm text-meta text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/30"
          >
            Forgot password?
          </Link>
        }
      />
      <Button type="submit" size="lg" className="mt-1 w-full">
        Sign in
      </Button>
    </form>
  );
}
