import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRawSession } from "@/lib/auth/session";
import { unauthorized, forbidden, notFound } from "@/lib/errors";
import { can } from "@/lib/permissions";

// Re-export for admin pages that need both the context and the check.
export { can };

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  mustChangePassword: boolean;
}

export interface AuthContext {
  user: AuthUser;
  roleKeys: string[];
  permissions: string[];
  sessionId: string;
}

/**
 * Load the authenticated context for the current request (cached per request).
 * Returns null for anonymous visitors.
 */
export const getAuthContext = cache(async (): Promise<AuthContext | null> => {
  // The session is inherently per-request (cookie + sliding-expiry timestamps
  // guarded against `Date.now()`) — defer past prerender so the static shell
  // never evaluates it (blocking-prerender-current-time). Resolves immediately
  // at request time, including inside route handlers.
  await connection();
  const raw = await getRawSession();
  if (!raw) return null;
  const user = await prisma.user.findUnique({
    where: { id: raw.userId },
    select: {
      id: true,
      email: true,
      name: true,
      status: true,
      deletedAt: true,
      mustChangePassword: true,
      roles: {
        select: {
          role: {
            select: {
              key: true,
              permissions: { select: { permission: { select: { key: true } } } },
            },
          },
        },
      },
    },
  });
  if (!user || user.deletedAt || user.status !== "ACTIVE") return null;
  const roleKeys = user.roles.map((r) => r.role.key);
  const permissions = user.roles.flatMap((r) => r.role.permissions.map((p) => p.permission.key));
  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      mustChangePassword: user.mustChangePassword,
    },
    roleKeys,
    permissions: Array.from(new Set(permissions)),
    sessionId: raw.id,
  };
});

/** Require a logged-in admin session (401 otherwise). */
export async function requireAuth(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) throw unauthorized("Please sign in to continue");
  return ctx;
}

/* * Require a permission (401 when anonymous, 403 when authenticated but not permitted). */
export async function requirePermission(permission: string): Promise<AuthContext> {
  const ctx = await requireAuth();
  if (!can(ctx.permissions, ctx.roleKeys, permission)) {
    throw forbidden(`Missing permission: ${permission}`);
  }
  return ctx;
}

/** True when the context holds the given permission (UI-side helper for server components). */
export function hasPermission(
  ctx: AuthContext | null,
  permission: string
): boolean {
  if (!ctx) return false;
  return can(ctx.permissions, ctx.roleKeys, permission);
}

/** Fetch-or-404 helper to keep services terse. */
export function requireFound<T>(value: T | null, message = "Resource not found"): T {
  if (value === null || value === undefined) throw notFound(message);
  return value;
}
