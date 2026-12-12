"use client";

import { useRef, useState } from "react";

import { AuthNotConnected } from "@/components/auth/auth-not-connected";
import { FormField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { useFormValidation } from "@/hooks/use-form-validation";
import { validateEmail } from "@/lib/validation";

type Field = "email";
const validators = { email: (v: string) => validateEmail(v) };

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [notConnected, setNotConnected] = useState(false);
  const { errors, onFieldChange, onFieldBlur, validateAll } = useFormValidation<Field>(validators);
  const inputRef = useRef<HTMLInputElement>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (validateAll({ email })) {
      inputRef.current?.focus();
      setNotConnected(false);
      return;
    }
    setNotConnected(true);
  }

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-5">
      {notConnected && <AuthNotConnected action="Password reset" />}
      <FormField
        ref={inputRef}
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@company.com"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          onFieldChange("email", e.target.value, { email: e.target.value });
        }}
        onBlur={(e) => onFieldBlur("email", e.target.value, { email })}
        error={errors.email}
      />
      <Button type="submit" size="lg" className="w-full">
        Send reset link
      </Button>
    </form>
  );
}
