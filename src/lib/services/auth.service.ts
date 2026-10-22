import "server-only";
import { randomBytes, createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { unauthorized, badRequest, ApiError } from "@/lib/errors";
import { verifyPassword, hashPassword, passwordPolicyIssues } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { recordAudit } from "@/lib/audit";
import { sendMail } from "@/lib/mail";
import { logger } from "@/lib/logger";
import { siteUrl } from "@/lib/utils";

/**
 * Authentication service: login (with lockout), logout, password reset.
 * Rate limits are enforced by the route handlers through enforceRateLimit;
 * login additionally carries a per-account failed-attempt lockout.
 */

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;
const RESET_TTL_MINUTES = 60;

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export interface LoginMeta {
  ip?: string | null;
  userAgent?: string | null;
}

export async function login(input: { email: string; password: string }, meta: LoginMeta = {}) {
  // Generic error: never reveal whether the account exists.
  const invalid = () => new ApiError(401, "Invalid email or password", "invalid_credentials");

  const user = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase().trim() },
    include: { roles: { select: { role: { select: { key: true } } } } },
  });
  if (!user || user.deletedAt) {
    // Perform a dummy hash to equalize timing for unknown accounts.
    await verifyPassword("$argon2id$v=19$m=19456,t=2,p=1$Y01vVVVZUElUZQ$0000000000000000000000000000000000000000000", input.password).catch(() => false);
    throw invalid();
  }
  if (user.status !== "ACTIVE") {
    throw new ApiError(403, "This account is suspended. Contact the administrator.", "account_suspended");
  }
  if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
    const minutes = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
    await recordAudit({
      actorId: user.id, actorEmail: user.email,
      action: "auth.login_blocked_locked", resourceType: "user", resourceId: user.id, ...meta,
    });
    throw new ApiError(
      429,
      `Account temporarily locked after repeated failed attempts. Try again in ${minutes} minute(s).`,
      "account_locked"
    );
  }

  const valid = await verifyPassword(user.passwordHash, input.password);
  if (!valid) {
    const failed = user.failedLoginCount + 1;
    const lock = failed >= MAX_FAILED_ATTEMPTS;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: lock ? 0 : failed,
        lockedUntil: lock ? new Date(Date.now() + LOCKOUT_MINUTES * 60_000) : null,
      },
    });
    await recordAudit({
      actorId: user.id, actorEmail: user.email,
      action: "auth.login_failed", resourceType: "user", resourceId: user.id,
      metadata: { failedAttempts: failed, locked: lock }, ...meta,
    });
    if (lock) {
      throw new ApiError(
        429,
        `Too many failed attempts. Account locked for ${LOCKOUT_MINUTES} minutes.`,
        "account_locked"
      );
    }
    throw invalid();
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date(), failedLoginCount: 0, lockedUntil: null },
  });
  const { csrfToken } = await createSession(user.id, meta);
  await recordAudit({
    actorId: user.id, actorEmail: user.email,
    action: "auth.login", resourceType: "session", resourceId: user.id, ...meta,
  });
  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      mustChangePassword: user.mustChangePassword,
      roles: user.roles.map((r) => r.role.key),
    },
    csrfToken,
  };
}

export async function logout(ctx: { user: { id: string; email: string } }, meta: LoginMeta = {}) {
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "auth.logout", resourceType: "session", resourceId: ctx.user.id, ...meta,
  });
}

/** Request a password reset link. Always returns success (no account enumeration). */
export async function forgotPassword(email: string, meta: LoginMeta = {}) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
  if (!user || user.deletedAt || user.status !== "ACTIVE") {
    logger.info({ email: "[redacted]" }, "password reset requested for unknown/inactive account");
    return { sent: true };
  }
  // Reuse a still-valid token instead of flooding the inbox.
  const existing = await prisma.passwordResetToken.findFirst({
    where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  const token = randomBytes(32).toString("base64url");
  if (!existing) {
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(token),
        expiresAt: new Date(Date.now() + RESET_TTL_MINUTES * 60_000),
      },
    });
  }
  const effectiveToken = existing ? null : token;
  const resetUrl = `${siteUrl()}/admin/reset-password?token=${encodeURIComponent(effectiveToken ?? token)}`;
  await sendMail({
    to: user.email,
    subject: "Reset your Nangli Tirath admin password",
    text: [
      `Hello ${user.name},`,
      "",
      "A password reset was requested for your admin account.",
      effectiveToken
        ? `Reset link (valid for ${RESET_TTL_MINUTES} minutes):\n${resetUrl}`
        : "A reset is already pending for this account — use the most recent email, or request a new link in an hour.",
      "",
      "If you did not request this, you can safely ignore this email.",
    ].join("\n"),
  });
  // In development sendMail logs the body — expose the link to the operator log.
  if (!effectiveToken && process.env.NODE_ENV !== "production") {
    logger.warn("password reset: reusing existing pending token (check earlier email/log)");
  }
  await recordAudit({
    actorId: user.id, actorEmail: user.email,
    action: "auth.forgot_password", resourceType: "user", resourceId: user.id, ...meta,
  });
  return { sent: true };
}

export async function resetPassword(
  input: { token: string; password: string },
  meta: LoginMeta = {}
) {
  const issues = passwordPolicyIssues(input.password);
  if (issues.length) throw badRequest(issues.join(" "));
  const tokenHash = sha256(input.token);
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });
  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    throw new ApiError(400, "This reset link is invalid or has expired", "invalid_reset_token");
  }
  const passwordHash = await hashPassword(input.password);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash, mustChangePassword: false, failedLoginCount: 0, lockedUntil: null },
    }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    prisma.session.updateMany({ where: { userId: record.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
  await recordAudit({
    actorId: record.userId, actorEmail: record.user.email,
    action: "auth.reset_password", resourceType: "user", resourceId: record.userId, ...meta,
  });
  return { reset: true };
}

export async function changeOwnPassword(
  ctx: { user: { id: string; email: string }; sessionId: string },
  input: { currentPassword: string; password: string },
  meta: LoginMeta = {}
) {
  const issues = passwordPolicyIssues(input.password);
  if (issues.length) throw badRequest(issues.join(" "));
  const user = await prisma.user.findUnique({ where: { id: ctx.user.id } });
  if (!user) throw unauthorized();
  const valid = await verifyPassword(user.passwordHash, input.currentPassword);
  if (!valid) throw new ApiError(401, "Current password is incorrect", "invalid_credentials");
  const passwordHash = await hashPassword(input.password);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash, mustChangePassword: false },
  });
  // Keep the current session, revoke the rest.
  await prisma.session.updateMany({
    where: { userId: user.id, revokedAt: null, id: { not: ctx.sessionId } },
    data: { revokedAt: new Date() },
  });
  await recordAudit({
    actorId: user.id, actorEmail: user.email,
    action: "auth.change_password", resourceType: "user", resourceId: user.id, ...meta,
  });
  return { changed: true };
}
