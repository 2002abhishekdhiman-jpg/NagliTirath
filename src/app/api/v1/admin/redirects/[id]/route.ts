import "server-only";
import { withErrors, ok } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { idParam, type RouteCtx } from "@/lib/api/factory";
import { deleteRedirect } from "@/lib/services/redirect.service";

/** DELETE /api/v1/admin/redirects/[id] — delete a redirect rule. */
export const DELETE = withErrors(async (request: Request, ctx: RouteCtx) => {
  const auth = await requirePermission("redirects.manage");
  await assertCsrf(request);
  const id = await idParam(ctx);
  await deleteRedirect(auth, id, await getRequestMeta());
  return ok({ deleted: true });
});
