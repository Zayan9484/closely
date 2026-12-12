/**
 * Lightweight client-side validators for Milestone 1 forms.
 * Server-side validation is added with the real auth actions in Milestone 2;
 * client checks are a UX convenience, not a security boundary.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const PASSWORD_MIN_LENGTH = 8;

export function validateEmail(value: string): string | undefined {
  const v = value.trim();
  if (!v) return "Enter your email address.";
  if (v.length > 254 || !EMAIL_RE.test(v)) return "Enter a valid email address.";
}

export function validatePassword(value: string, { forSignup = false } = {}): string | undefined {
  if (!value) return "Enter your password.";
  if (forSignup) {
    if (value.length < PASSWORD_MIN_LENGTH)
      return `Use at least ${PASSWORD_MIN_LENGTH} characters.`;
    if (value.length > 128) return "Use 128 characters or fewer.";
  }
}

export function validateName(value: string): string | undefined {
  const v = value.trim();
  if (!v) return "Enter your name.";
  if (v.length > 80) return "Use 80 characters or fewer.";
}

/** 0–4 heuristic strength score used for the signup meter. */
export function passwordStrength(value: string): 0 | 1 | 2 | 3 | 4 {
  if (!value) return 0;
  let score = 0;
  if (value.length >= PASSWORD_MIN_LENGTH) score++;
  if (value.length >= 12) score++;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
  if (/\d/.test(value) && /[^A-Za-z0-9]/.test(value)) score++;
  return Math.min(score, 4) as 0 | 1 | 2 | 3 | 4;
}
