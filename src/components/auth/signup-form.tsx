"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { AuthNotConnected } from "@/components/auth/auth-not-connected";
import { FormField, PasswordField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { plans } from "@/config/plans";
import { cn } from "@/lib/utils";
import {
  PASSWORD_MIN_LENGTH,
  passwordStrength,
  validateEmail,
  validateName,
  validatePassword,
} from "@/lib/validation";

type Errors = { name?: string; email?: string; password?: string };

const strengthLabels = ["Too short", "Weak", "Fair", "Good", "Strong"] as const;
const strengthColors = ["bg-foreground/15", "bg-objection", "bg-pain", "bg-buying", "bg-buying"] as const;

export function SignupForm() {
  const params = useSearchParams();
  const selectedPlan = plans.find((p) => p.id === params.get("plan") && p.priceMonthly > 0);

  const [errors, setErrors] = useState<Errors>({});
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const tooShort = password.length < PASSWORD_MIN_LENGTH;
  // Short passwords always read as the weakest level, whatever their mix.
  const strength = tooShort ? 1 : Math.max(passwordStrength(password), 1);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const next: Errors = {
      name: validateName(String(data.get("name") ?? "")),
      email: validateEmail(String(data.get("email") ?? "")),
      password: validatePassword(String(data.get("password") ?? ""), { forSignup: true }),
    };
    setErrors(next);
    setSubmitted(!next.name && !next.email && !next.password);
  }

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-5">
      {selectedPlan && (
        <div className="rounded-lg border bg-surface px-3.5 py-3 text-sm">
          <p className="font-medium">
            You picked {selectedPlan.name} · ${selectedPlan.priceMonthly}/month
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Every account starts on Free. You can upgrade from your dashboard once you&apos;re in.
          </p>
        </div>
      )}
      {submitted && <AuthNotConnected action="Account creation" />}
      <FormField
        label="Full name"
        name="name"
        autoComplete="name"
        placeholder="Alex Morgan"
        error={errors.name}
        autoFocus
      />
      <FormField
        label="Work email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@company.com"
        error={errors.email}
      />
      <div className="grid gap-2">
        <PasswordField
          label="Password"
          name="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        />
        {password && !errors.password && (
          <div className="flex items-center gap-3" aria-live="polite">
            <div className="grid flex-1 grid-cols-4 gap-1">
              {[1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className={cn(
                    "h-1 rounded-full transition-colors",
                    strength >= i ? strengthColors[strength] : "bg-foreground/10"
                  )}
                />
              ))}
            </div>
            <span className="w-16 text-right text-xs text-muted-foreground">
              {tooShort ? strengthLabels[0] : strengthLabels[strength]}
            </span>
          </div>
        )}
      </div>
      <Button type="submit" size="lg" className="mt-1 h-10 w-full">
        Create account
      </Button>
    </form>
  );
}
