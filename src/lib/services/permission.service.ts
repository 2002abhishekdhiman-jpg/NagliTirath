import "server-only";
import { can } from "@/lib/permissions";
import type { AuthContext } from "@/lib/auth/context";

/**
 * Permission service: reads the database-backed catalog and computes a
 * user's effective access. Server routes re-check these on every sensitive
 * operation — UI visibility derived from this is never sufficient alone.
 */

export async function getPermissionCatalog() {
  const { prisma } = await import("@/lib/prisma");
  const permissions = await prisma.permission.findMany({ orderBy: [{ group: "asc" }, { key: "asc" }] });
  const groups = Array.from(new Set(permissions.map((p) => p.group)));
  return { permissions, groups };
}

export interface EffectiveAccess {
  userId: string;
  roleKeys: string[];
  permissions: string[];
  /** Granted permission keys + implicit system role grants. */
  effective: string[];
}

/** Everything the context can actually do, for /api/v1/auth/me. */
export function effectiveAccess(ctx: AuthContext): EffectiveAccess {
  const granted = new Set(ctx.permissions);
  if (ctx.roleKeys.includes("super_admin")) {
    return {
      userId: ctx.user.id,
      roleKeys: ctx.roleKeys,
      permissions: ctx.permissions,
      effective: ["*"],
    };
  }
  return {
    userId: ctx.user.id,
    roleKeys: ctx.roleKeys,
    permissions: ctx.permissions,
    effective: Array.from(granted),
  };
}

/** Test a single permission against the context. */
export function canAccess(ctx: AuthContext | null, permission: string): boolean {
  if (!ctx) return false;
  return can(ctx.permissions, ctx.roleKeys, permission);
}
