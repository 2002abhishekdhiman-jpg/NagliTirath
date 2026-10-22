import "server-only";
import { withErrors, ok, parseOrThrow } from "@/lib/errors";
import { requireAuth } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { changePasswordSchema } from "@/lib/schemas/auth";
import { changeOwnPassword } from "@/lib/services/auth.service";

/** POST /api/v1/auth/change-password — change the signed-in user's password. */
export const POST = withErrors(async (request: Request) => {
  const ctx = await requireAuth();
  await assertCsrf(request);
  const input = parseOrThrow(changePasswordSchema, await request.json().catch(() => null));
  const meta = await getRequestMeta();
  const result = await changeOwnPassword(
    { user: ctx.user, sessionId: ctx.sessionId },
    { currentPassword: input.currentPassword, password: input.password },
    meta
  );
  return ok(result);
});
