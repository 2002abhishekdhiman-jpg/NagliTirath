import "server-only";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { notFound, conflict, badRequest } from "@/lib/errors";
import { recordAudit } from "@/lib/audit";
import type { AuthContext } from "@/lib/auth/context";
import { ROLE_PERMISSIONS, SYSTEM_ROLES } from "@/lib/permissions";

/**
 * Roles & permissions administration.
 * Role-permission grants live in the database; these services are the only
 * supported way to change them (the API enforces roles.manage on every call).
 */

export async function listRolesWithPermissions() {
  const roles = await prisma.role.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      permissions: { select: { permission: { select: { key: true } } } },
      _count: { select: { users: true } },
    },
  });
  const permissions = await prisma.permission.findMany({ orderBy: [{ group: "asc" }, { key: "asc" }] });
  const groups = Array.from(new Set(permissions.map((p) => p.group)));
  return {
    roles: roles.map((r) => ({
      id: r.id,
      key: r.key,
      name: r.name,
      description: r.description,
      isSystem: r.isSystem,
      userCount: r._count.users,
      permissions: r.permissions.map((p) => p.permission.key),
    })),
    permissions: permissions.map((p) => ({ key: p.key, group: p.group, description: p.description })),
    groups,
  };
}

export const roleInputSchema = z.object({
  key: z
    .string()
    .trim()
    .min(2)
    .max(50)
    .regex(/^[a-z][a-z0-9_]*$/, "Key must be lowercase letters/numbers/underscores"),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).nullable().optional(),
});

export async function createRole(ctx: AuthContext, input: unknown, meta = {}) {
  const data = roleInputSchema.parse(input);
  const existing = await prisma.role.findUnique({ where: { key: data.key } });
  if (existing) throw conflict(`Role "${data.key}" already exists`);
  const role = await prisma.role.create({
    data: { key: data.key, name: data.name, description: data.description ?? null, isSystem: false },
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "role.create", resourceType: "role", resourceId: role.id,
    metadata: { key: role.key }, ...meta,
  });
  return role;
}

export async function updateRolePermissions(
  ctx: AuthContext,
  roleId: string,
  permissionKeys: string[],
  meta = {}
) {
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) throw notFound("Role not found");
  const wanted = await prisma.permission.findMany({ where: { key: { in: permissionKeys } } });
  if (wanted.length !== new Set(permissionKeys).size) throw badRequest("Unknown permission key supplied");
  await prisma.$transaction([
    prisma.rolePermission.deleteMany({ where: { roleId } }),
    prisma.rolePermission.createMany({
      data: wanted.map((p) => ({ roleId, permissionId: p.id })),
      skipDuplicates: true,
    }),
  ]);
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "role.permissions_update", resourceType: "role", resourceId: roleId,
    metadata: { key: role.key, count: wanted.length }, ...meta,
  });
}

export async function updateRoleMeta(
  ctx: AuthContext,
  roleId: string,
  input: { name?: string; description?: string | null },
  meta = {}
) {
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) throw notFound("Role not found");
  const updated = await prisma.role.update({
    where: { id: roleId },
    data: { name: input.name, description: input.description === undefined ? undefined : input.description },
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "role.update", resourceType: "role", resourceId: roleId,
    metadata: { fields: Object.keys(input) }, ...meta,
  });
  return updated;
}

export async function deleteRole(ctx: AuthContext, roleId: string, meta = {}) {
  const role = await prisma.role.findUnique({ where: { id: roleId }, include: { _count: { select: { users: true } } } });
  if (!role) throw notFound("Role not found");
  if (role.isSystem || role.key.startsWith("super_")) {
    throw conflict("Built-in roles cannot be deleted");
  }
  if (role._count.users > 0) {
    throw conflict("Role is still assigned to users. Reassign them first.");
  }
  await prisma.role.delete({ where: { id: roleId } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "role.delete", resourceType: "role", resourceId: roleId,
    metadata: { key: role.key }, ...meta,
  });
}

/** Restore a system role's seeded permission defaults. */
export async function resetSystemRole(ctx: AuthContext, roleId: string, meta = {}) {
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) throw notFound("Role not found");
  const defaults = ROLE_PERMISSIONS[role.key as keyof typeof ROLE_PERMISSIONS];
  if (!defaults) throw badRequest("Only seeded system roles have defaults to restore");
  await updateRolePermissions(ctx, roleId, defaults, {});
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "role.reset_defaults", resourceType: "role", resourceId: roleId,
    metadata: { key: role.key }, ...meta,
  });
  return { restored: defaults.length };
}

export { SYSTEM_ROLES };
