/** Password policy — pure module, safe for client bundles. */

export const PASSWORD_MIN_LENGTH = 10;

export function passwordPolicyIssues(password: string): string[] {
  const issues: string[] = [];
  if (password.length < PASSWORD_MIN_LENGTH) {
    issues.push(`Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`);
  }
  if (!/[a-zA-Z]/.test(password) || !/[0-9\W_]/.test(password)) {
    issues.push("Password must combine letters with numbers or symbols.");
  }
  return issues;
}
