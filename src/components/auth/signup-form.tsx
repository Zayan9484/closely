"use client";

import { useRef, useState } from "react";

import { AuthNotConnected } from "@/components/auth/auth-not-connected";
import { FormField, PasswordField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { useFormValidation } from "@/hooks/use-form-validation";
import { PASSWORD_MIN_LENGTH, validateEmail, validateName, validatePassword } from "@/lib/validation";

type Field = "name" | "email" | "password";
const validators = {
  name: (v: string) => validateName(v),
  email: (v: string) => validateEmail(v),
  password: (v: string) => validatePassword(v, { forSignup: true }),
};

export function SignupForm() {
  const [values, setValues] = useState<Record<Field, string>>({ name: "", email: "", password: "" });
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
      {notConnected && <AuthNotConnected action="Account creation" />}
      <FormField
        label="Full name"
        name="name"
        autoComplete="name"
        placeholder="Alex Morgan"
        value={values.name}
        onChange={(e) => change("name", e.target.value)}
        onBlur={(e) => onFieldBlur("name", e.target.value, values)}
        error={errors.name}
      />
      <FormField
        label="Work email"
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
        autoComplete="new-password"
        value={values.password}
        onChange={(e) => change("password", e.target.value)}
        onBlur={(e) => onFieldBlur("password", e.target.value, values)}
        error={errors.password}
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
      />
      <Button type="submit" size="lg" className="mt-1 w-full">
        Create account
      </Button>
    </form>
  );
}
