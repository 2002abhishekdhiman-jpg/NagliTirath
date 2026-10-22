import "server-only";
import { z } from "zod";
import { withErrors, ok, parseOrThrow } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { idParam, parseBody, type RouteCtx } from "@/lib/api/factory";
import { updateRoleMeta, deleteRole } from "@/lib/services/role.service";

const metaSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(300).nullable().optional(),
});

/** PATCH /api/v1/admin/roles/[id] — rename a role / edit its description. */
export const PATCH = withErrors(async (request: Request, ctx: RouteCtx) => {
  const auth = await requirePermission("roles.manage");
  await assertCsrf(request);
  const roleId = await idParam(ctx);
  const input = parseOrThrow(metaSchema, await parseBody(request));
  const meta = await getRequestMeta();
  const role = await updateRoleMeta(auth, roleId, input, meta);
  return ok(role);
});

/** DELETE /api/v1/admin/roles/[id] — delete a non-system, unassigned role. */
export const DELETE = withErrors(async (request: Request, ctx: RouteCtx) => {
  const auth = await requirePermission("roles.manage");
  await assertCsrf(request);
  const roleId = await idParam(ctx);
  const meta = await getRequestMeta();
  await deleteRole(auth, roleId, meta);
  return ok({ deleted: true });
});
