import "server-only";
import { withErrors, ok, unauthorized } from "@/lib/errors";
import { getAuthContext } from "@/lib/auth/context";
import { effectiveAccess } from "@/lib/services/permission.service";

/** GET /api/v1/auth/me — current session user, roles and effective access. */
export const GET = withErrors(async () => {
  const ctx = await getAuthContext();
  if (!ctx) throw unauthorized("Not signed in");
  return ok({
    user: ctx.user,
    roles: ctx.roleKeys,
    permissions: ctx.permissions,
    access: effectiveAccess(ctx),
  });
});
