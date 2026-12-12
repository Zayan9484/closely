"use client";

import { useActionState, useState, useTransition } from "react";

import type { AuthActionState } from "@/app/actions/auth";
import { useFormValidation } from "@/hooks/use-form-validation";

type Action = (prev: AuthActionState, formData: FormData) => Promise<AuthActionState>;
type Validators<K extends string> = Record<K, (value: string, values: Record<K, string>) => string | undefined>;

/**
 * Shared wiring for auth forms: client-side validation timing
 * (useFormValidation), then a Server Action via useActionState.
 * In preview mode the action is never called; `notConnected` is set instead.
 */
export function useAuthForm<K extends string>({
  action,
  validators,
  initialValues,
  preview,
}: {
  action: Action;
  validators: Validators<K>;
  initialValues: Record<K, string>;
  preview: boolean;
}) {
  const [values, setValues] = useState(initialValues);
  const [notConnected, setNotConnected] = useState(false);
  const [serverErrorsDismissed, setServerErrorsDismissed] = useState(false);
  const validation = useFormValidation<K>(validators);
  const [state, formAction, actionPending] = useActionState(action, { status: "idle" });
  const [transitionPending, startTransition] = useTransition();

  const pending = actionPending || transitionPending;

  function change(name: K, value: string) {
    const next = { ...values, [name]: value };
    setValues(next);
    validation.onFieldChange(name, value, next);
    setServerErrorsDismissed(true);
  }

  function blur(name: K) {
    validation.onFieldBlur(name, values[name], values);
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const invalid = validation.validateAll(values);
    if (invalid) {
      e.currentTarget.querySelector<HTMLInputElement>(`[name="${invalid}"]`)?.focus();
      setNotConnected(false);
      return;
    }
    if (preview) {
      setNotConnected(true);
      return;
    }
    const formData = new FormData(e.currentTarget);
    setServerErrorsDismissed(false);
    startTransition(() => formAction(formData));
  }

  const serverFieldErrors =
    state.status === "error" && !serverErrorsDismissed ? (state.fieldErrors ?? {}) : {};

  /** Client error first, then the server's (shown until the user edits again). */
  function errorFor(name: K): string | undefined {
    return validation.errors[name] ?? serverFieldErrors[name];
  }

  return {
    values,
    change,
    blur,
    onSubmit,
    pending,
    state,
    notConnected,
    errorFor,
    formError: state.status === "error" && !pending ? state.message : undefined,
  };
}
