import "server-only";
import { z } from "zod";
import { withErrors, ok, parseOrThrow, notFound } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { idParam, parseBody } from "@/lib/api/factory";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import type { NavInput } from "@/lib/services/site.service";

const patchSchema = z.custom<Partial<NavInput>>();

async function getNav(id: string) {
  const item = await prisma.navigationItem.findUnique({ where: { id } });
  if (!item) throw notFound("Navigation item not found");
  return item;
}

/** PATCH /api/v1/admin/navigation/[id] — update a navigation item. */
export const PATCH = withErrors(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const auth = await requirePermission("navigation.update");
  await assertCsrf(request);
  const id = decodeURIComponent((await ctx.params).id);
  const input = parseOrThrow(patchSchema, await parseBody(request));
  const existing = await getNav(id);
  const meta = await getRequestMeta();
  const updated = await prisma.navigationItem.update({
    where: { id: existing.id },
    data: {
      label: input.label,
      href: input.href,
      position: input.position,
      parentLabel: input.parentLabel === undefined ? undefined : input.parentLabel,
      sortOrder: input.sortOrder,
      visible: input.visible,
      locale: input.locale,
    },
  });
  await recordAudit({
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: "navigation.update",
    resourceType: "navigation",
    resourceId: id,
    metadata: { fields: Object.keys(input) },
    ...meta,
  });
  return ok(updated);
});

/** DELETE /api/v1/admin/navigation/[id] — delete a navigation item. */
export const DELETE = withErrors(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const auth = await requirePermission("navigation.delete");
  await assertCsrf(request);
  const id = decodeURIComponent((await ctx.params).id);
  const existing = await getNav(id);
  const meta = await getRequestMeta();
  await prisma.navigationItem.delete({ where: { id: existing.id } });
  await recordAudit({
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: "navigation.delete",
    resourceType: "navigation",
    resourceId: id,
    ...meta,
  });
  return ok({ deleted: true });
});
