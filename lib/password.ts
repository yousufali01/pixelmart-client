export interface PasswordCheck {
  label: string;
  passed: boolean;
}

export interface PasswordValidationResult {
  valid: boolean;
  score: number;
  strengthLabel: "Weak" | "Fair" | "Good" | "Strong";
  checks: PasswordCheck[];
  message: string | null;
}

export function validatePassword(password: string): PasswordValidationResult {
  const checks: PasswordCheck[] = [
    { label: "At least 8 characters", passed: password.length >= 8 },
    { label: "One uppercase letter", passed: /[A-Z]/.test(password) },
    { label: "One lowercase letter", passed: /[a-z]/.test(password) },
    { label: "One number", passed: /\d/.test(password) },
    { label: "One special character", passed: /[^A-Za-z0-9]/.test(password) },
  ];

  const score = checks.filter((c) => c.passed).length;
  const valid = checks.every((c) => c.passed);

  let strengthLabel: PasswordValidationResult["strengthLabel"] = "Weak";
  if (score === 5) strengthLabel = "Strong";
  else if (score >= 4) strengthLabel = "Good";
  else if (score >= 3) strengthLabel = "Fair";

  const firstFailed = checks.find((c) => !c.passed);

  return {
    valid,
    score,
    strengthLabel,
    checks,
    message: firstFailed ? `Password requires: ${firstFailed.label.toLowerCase()}.` : null,
  };
}
