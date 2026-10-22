import "server-only";
import { z } from "zod";
import { withErrors, ok, parseOrThrow } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { idParam, parseBody, type RouteCtx } from "@/lib/api/factory";
import { setUserPassword } from "@/lib/services/user.service";

const bodySchema = z.object({
  password: z.string().min(10, "Password must be at least 10 characters").max(200),
  mustChange: z.boolean().default(true),
  revokeSessions: z.boolean().default(true),
});

/** POST /api/v1/admin/users/[id]/password — set a user's password (admin reset). */
export const POST = withErrors(async (request: Request, ctx: RouteCtx) => {
  const auth = await requirePermission("users.manage");
  await assertCsrf(request);
  const id = await idParam(ctx);
  const input = parseOrThrow(bodySchema, await parseBody(request));
  const meta = await getRequestMeta();
  await setUserPassword(
    auth,
    id,
    input.password,
    { mustChange: input.mustChange, revokeSessions: input.revokeSessions },
    meta
  );
  return ok({ updated: true });
});
