import "server-only";
import { withErrors, ok, parseOrThrow } from "@/lib/errors";
import { clientKey, enforceRateLimit } from "@/lib/rate-limit";
import { getRequestMeta } from "@/lib/auth/session";
import { resetPasswordSchema } from "@/lib/schemas/auth";
import { resetPassword } from "@/lib/services/auth.service";

/** POST /api/v1/auth/reset-password — consume a reset token and set a new password. */
export const POST = withErrors(async (request: Request) => {
  const ip = clientKey(request);
  enforceRateLimit(`reset:${ip}`, {
    name: "auth:reset",
    windowMs: 15 * 60 * 1000,
    max: 10,
  });
  const input = parseOrThrow(resetPasswordSchema, await request.json().catch(() => null));
  const meta = await getRequestMeta();
  const result = await resetPassword(
    { token: input.token, password: input.password },
    meta
  );
  return ok(result);
});
