import "server-only";
import { withErrors, ok } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { idParam, type RouteCtx } from "@/lib/api/factory";
import { resetSystemRole } from "@/lib/services/role.service";

/** POST /api/v1/admin/roles/[id]/reset — restore a system role's default permissions. */
export const POST = withErrors(async (request: Request, ctx: RouteCtx) => {
  const auth = await requirePermission("roles.manage");
  await assertCsrf(request);
  const roleId = await idParam(ctx);
  const meta = await getRequestMeta();
  await resetSystemRole(auth, roleId, meta);
  return ok({ reset: true });
});
