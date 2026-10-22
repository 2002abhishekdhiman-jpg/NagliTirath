import "server-only";
import argon2 from "argon2";
export { PASSWORD_MIN_LENGTH, passwordPolicyIssues } from "@/lib/auth/password-policy";

/** Password hashing with Argon2id (memory-hard, OWASP recommended). */
export async function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain, { type: argon2.argon2id, memoryCost: 19_456, timeCost: 2, parallelism: 1 });
}

/** Verify a password against a stored hash. Never throws on malformed hashes. */
export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}
