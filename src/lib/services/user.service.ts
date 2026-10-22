import "server-only";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { notFound, conflict, badRequest, forbidden } from "@/lib/errors";
import { hashPassword, passwordPolicyIssues } from "@/lib/auth/password";
import { revokeAllSessions } from "@/lib/auth/session";
import { recordAudit } from "@/lib/audit";
import type { AuthContext } from "@/lib/auth/context";
import { escapeLike, offsetFor, pageMeta } from "@/lib/services/list";
import { listQuerySchema } from "@/lib/schemas/query";

/**
 * User management.
 *
 * Hard rule: the LAST active super admin can never be deleted, suspended or
 * demoted — even by another super admin. This prevents accidental lockout of
 * the entire platform.
 */

export const userAdminSelect = {
  id: true,
  email: true,
  name: true,
  status: true,
  mustChangePassword: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
  roles: { select: { role: { select: { key: true, name: true } } } },
} as const;

export type AdminUser = Awaited<ReturnType<typeof listUsers>>["items"][number];

export async function countActiveSuperAdmins(excludeUserId?: string): Promise<number> {
  return prisma.user.count({
    where: {
      status: "ACTIVE",
      deletedAt: null,
      ...(excludeUserId ? { id: { not: excludeUserId } } : {}),
      roles: { some: { role: { key: "super_admin" } } },
    },
  });
}

export async function isLastSuperAdmin(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { roles: { select: { role: { select: { key: true } } } } },
  });
  if (!user?.roles.some((r) => r.role.key === "super_admin")) return false;
  const others = await countActiveSuperAdmins(userId);
  return others === 0;
}

export async function listUsers(query: z.infer<typeof listQuerySchema> & { status?: string }) {
  const where = {
    deletedAt: null,
    ...(query.status && query.status !== "ALL" ? { status: query.status as never } : {}),
    ...(query.q
      ? {
          OR: [
            { email: { contains: escapeLike(query.q) } },
            { name: { contains: escapeLike(query.q) } },
          ],
        }
      : {}),
  };
  const [total, items] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: userAdminSelect,
      orderBy: { createdAt: "asc" },
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) };
}

export async function getUserAdmin(id: string) {
  const user = await prisma.user.findFirst({
    where: { OR: [{ id }, { email: id }], deletedAt: null },
    select: userAdminSelect,
  });
  if (!user) throw notFound("User not found");
  return user;
}

export const createUserSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(200),
  name: z.string().trim().min(2, "Name is required").max(120),
  password: z.string().min(10, "Password must be at least 10 characters"),
  roleKeys: z.array(z.string().trim().min(1)).min(1, "Assign at least one role"),
  mustChangePassword: z.boolean().default(true),
});

export const updateUserSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200).optional(),
  name: z.string().trim().min(2).max(120).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
  roleKeys: z.array(z.string().trim().min(1)).min(1).optional(),
  mustChangePassword: z.boolean().optional(),
});

export async function createUser(ctx: AuthContext, input: unknown, meta = {}) {
  const data = createUserSchema.parse(input);
  const issues = passwordPolicyIssues(data.password);
  if (issues.length) throw badRequest(issues.join(" "));
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing && !existing.deletedAt) throw conflict("A user with this email already exists");
  const roles = await prisma.role.findMany({ where: { key: { in: data.roleKeys } } });
  if (roles.length !== new Set(data.roleKeys).size) throw badRequest("Unknown role in roleKeys");
  const passwordHash = await hashPassword(data.password);
  const existingByEmail = await prisma.user.findUnique({ where: { email: data.email } });
  const base = { name: data.name, mustChangePassword: data.mustChangePassword };
  const userId = existingByEmail?.id ?? (await prisma.user.create({
    data: { email: data.email, ...base, passwordHash },
    select: { id: true },
  })).id;
  if (existingByEmail) {
    await prisma.user.update({
      where: { id: userId },
      data: { ...base, passwordHash, status: "ACTIVE", deletedAt: null },
    });
  }
  // Sync roles through the explicit join table.
  await prisma.$transaction([
    prisma.userRole.deleteMany({ where: { userId } }),
    prisma.userRole.createMany({
      data: roles.map((r) => ({ userId, roleId: r.id })),
      skipDuplicates: true,
    }),
  ]);
  const user = (await prisma.user.findUnique({
    where: { id: userId },
    select: userAdminSelect,
  }))!;
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "user.create", resourceType: "user", resourceId: user.id,
    metadata: { email: user.email, roles: data.roleKeys }, ...meta,
  });
  return user;
}

export async function updateUser(ctx: AuthContext, id: string, input: unknown, meta = {}) {
  const data = updateUserSchema.parse(input);
  const existing = await prisma.user.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw notFound("User not found");

  // Demotion guard: never remove the last super admin's access.
  const currentlySuper = (await prisma.user.findUnique({
    where: { id },
    select: { roles: { select: { role: { select: { key: true } } } } },
  }))?.roles.some((r) => r.role.key === "super_admin");
  if (currentlySuper && data.roleKeys && !data.roleKeys.includes("super_admin")) {
    if (await isLastSuperAdmin(id)) {
      throw forbidden("The last active Super Admin cannot be demoted. Promote another Super Admin first.");
    }
  }
  if (data.status === "SUSPENDED" && currentlySuper && (await isLastSuperAdmin(id))) {
    throw forbidden("The last active Super Admin cannot be suspended.");
  }

  let roles: Array<{ id: string }> | undefined;
  if (data.roleKeys) {
    const found = await prisma.role.findMany({ where: { key: { in: data.roleKeys } } });
    if (found.length !== new Set(data.roleKeys).size) throw badRequest("Unknown role in roleKeys");
    roles = found;
  }

  const user = (await prisma.user.update({
    where: { id },
    data: {
      email: data.email,
      name: data.name,
      status: data.status,
      mustChangePassword: data.mustChangePassword,
    },
    select: userAdminSelect,
  })) as Awaited<ReturnType<typeof listUsers>>["items"][number];

  if (roles) {
    await prisma.$transaction([
      prisma.userRole.deleteMany({ where: { userId: id } }),
      prisma.userRole.createMany({
        data: roles.map((r) => ({ userId: id, roleId: r.id })),
        skipDuplicates: true,
      }),
    ]);
  }

  // Suspension forces immediate logout of active sessions.
  if (data.status === "SUSPENDED") await revokeAllSessions(id);

  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "user.update", resourceType: "user", resourceId: id,
    metadata: { email: user.email, fields: Object.keys(data) }, ...meta,
  });
  return user;
}

export async function setUserPassword(
  ctx: AuthContext,
  id: string,
  newPassword: string,
  opts: { mustChange?: boolean; revokeSessions?: boolean } = {},
  meta = {}
) {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing || existing.deletedAt) throw notFound("User not found");
  const issues = passwordPolicyIssues(newPassword);
  if (issues.length) throw badRequest(issues.join(" "));
  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id },
    data: { passwordHash, mustChangePassword: opts.mustChange ?? false, failedLoginCount: 0, lockedUntil: null },
  });
  if (opts.revokeSessions !== false) await revokeAllSessions(id);
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "user.password_reset", resourceType: "user", resourceId: id,
    metadata: { email: existing.email }, ...meta,
  });
}

/** Soft delete + always revoke sessions. Last super admin is protected. */
export async function deleteUser(ctx: AuthContext, id: string, meta = {}) {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing || existing.deletedAt) throw notFound("User not found");
  if (await isLastSuperAdmin(id)) {
    throw forbidden("The last active Super Admin cannot be deleted. Promote another Super Admin first.");
  }
  if (id === ctx.user.id) {
    throw forbidden("You cannot delete your own account.");
  }
  await prisma.user.update({ where: { id }, data: { deletedAt: new Date(), status: "SUSPENDED" } });
  await revokeAllSessions(id);
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "user.delete", resourceType: "user", resourceId: id,
    metadata: { email: existing.email }, ...meta,
  });
}
