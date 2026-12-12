"use client";

import { useCallback, useRef, useState } from "react";

type Validators<K extends string> = Record<K, (value: string, values: Record<K, string>) => string | undefined>;

/**
 * Validation timing used by every CallProof form:
 * - nothing is shown on first render or while the user types for the first time;
 * - everything is validated on submit;
 * - after a failed submit, each field re-validates on change so errors clear as it's fixed;
 * - a field the user has edited and left (blur) may show its error.
 */
export function useFormValidation<K extends string>(validators: Validators<K>) {
  const [errors, setErrors] = useState<Partial<Record<K, string>>>({});
  const attempted = useRef(false);
  const edited = useRef(new Set<K>());

  const validateField = useCallback(
    (name: K, value: string, values: Record<K, string>) => {
      const message = validators[name](value, values);
      setErrors((prev) => (prev[name] === message ? prev : { ...prev, [name]: message }));
    },
    [validators]
  );

  /** Call from onChange with the field's new value and the current form values. */
  const onFieldChange = useCallback(
    (name: K, value: string, values: Record<K, string>) => {
      edited.current.add(name);
      if (attempted.current) validateField(name, value, values);
      else setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
    },
    [validateField]
  );

  /** Call from onBlur. Only shows an error for fields the user actually edited. */
  const onFieldBlur = useCallback(
    (name: K, value: string, values: Record<K, string>) => {
      if (edited.current.has(name)) validateField(name, value, values);
    },
    [validateField]
  );

  /** Validates everything. Returns the first invalid field name, or null when valid. */
  const validateAll = useCallback(
    (values: Record<K, string>): K | null => {
      attempted.current = true;
      const next: Partial<Record<K, string>> = {};
      let first: K | null = null;
      for (const name of Object.keys(validators) as K[]) {
        const message = validators[name](values[name] ?? "", values);
        next[name] = message;
        if (message && first === null) first = name;
      }
      setErrors(next);
      return first;
    },
    [validators]
  );

  const reset = useCallback(() => {
    attempted.current = false;
    edited.current.clear();
    setErrors({});
  }, []);

  return { errors, onFieldChange, onFieldBlur, validateAll, reset };
}
