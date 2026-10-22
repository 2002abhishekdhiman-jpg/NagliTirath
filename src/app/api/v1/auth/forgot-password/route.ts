import "server-only";
import { withErrors, ok, parseOrThrow } from "@/lib/errors";
import { clientKey, enforceRateLimit } from "@/lib/rate-limit";
import { getRequestMeta } from "@/lib/auth/session";
import { forgotPasswordSchema } from "@/lib/schemas/auth";
import { forgotPassword } from "@/lib/services/auth.service";

/**
 * POST /api/v1/auth/forgot-password — request a reset link.
 * Always answers success (no account enumeration). Without SMTP configured
 * the link is printed to the server log (outbox mode).
 */
export const POST = withErrors(async (request: Request) => {
  const ip = clientKey(request);
  enforceRateLimit(`forgot:${ip}`, {
    name: "auth:forgot",
    windowMs: 15 * 60 * 1000,
    max: 5,
  });
  const input = parseOrThrow(forgotPasswordSchema, await request.json().catch(() => null));
  const meta = await getRequestMeta();
  const result = await forgotPassword(input.email, meta);
  return ok(result);
});
