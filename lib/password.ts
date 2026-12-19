export interface PasswordCheck {
  label: string;
  passed: boolean;
  /** Required by the assignment rule; the others only raise the strength meter. */
  required: boolean;
}

/** Assignment rule, mirrored by the server: at least 6 characters, one uppercase, one lowercase. */
export const PASSWORD_MIN_LENGTH = 6;

export interface PasswordValidationResult {
  valid: boolean;
  score: number;
  strengthLabel: "Weak" | "Fair" | "Good" | "Strong";
  checks: PasswordCheck[];
  message: string | null;
}

export function validatePassword(password: string): PasswordValidationResult {
  const checks: PasswordCheck[] = [
    { label: `At least ${PASSWORD_MIN_LENGTH} characters`, passed: password.length >= PASSWORD_MIN_LENGTH, required: true },
    { label: "One uppercase letter", passed: /[A-Z]/.test(password), required: true },
    { label: "One lowercase letter", passed: /[a-z]/.test(password), required: true },
    { label: "A number (recommended)", passed: /\d/.test(password), required: false },
    { label: "A special character (recommended)", passed: /[^A-Za-z0-9]/.test(password), required: false },
  ];

  const score = checks.filter((c) => c.passed).length;
  const valid = checks.every((c) => c.passed || !c.required);

  let strengthLabel: PasswordValidationResult["strengthLabel"] = "Weak";
  if (score === 5) strengthLabel = "Strong";
  else if (score >= 4) strengthLabel = "Good";
  else if (score >= 3) strengthLabel = "Fair";

  const firstFailed = checks.find((c) => c.required && !c.passed);

  return {
    valid,
    score,
    strengthLabel,
    checks,
    message: firstFailed ? `Password requires: ${firstFailed.label.toLowerCase()}.` : null,
  };
}
