import "server-only";
import { z } from "zod";
import { withErrors, ok, parseOrThrow } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { idParam, parseBody, type RouteCtx } from "@/lib/api/factory";
import { updateRolePermissions } from "@/lib/services/role.service";

const bodySchema = z.object({
  permissionKeys: z.array(z.string().trim().min(1)).max(500),
});

/** PUT /api/v1/admin/roles/[id]/permissions — replace a role's permission set. */
export const PUT = withErrors(async (request: Request, ctx: RouteCtx) => {
  const auth = await requirePermission("roles.manage");
  await assertCsrf(request);
  const roleId = await idParam(ctx);
  const input = parseOrThrow(bodySchema, await parseBody(request));
  const meta = await getRequestMeta();
  await updateRolePermissions(auth, roleId, input.permissionKeys, meta);
  return ok({ updated: true });
});
