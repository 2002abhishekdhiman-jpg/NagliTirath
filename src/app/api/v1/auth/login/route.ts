import "server-only";
import { withErrors, ok, parseOrThrow } from "@/lib/errors";
import { rateLimit, clientKey, enforceRateLimit } from "@/lib/rate-limit";
import { getRequestMeta } from "@/lib/auth/session";
import { loginSchema } from "@/lib/schemas/auth";
import { login } from "@/lib/services/auth.service";

/**
 * POST /api/v1/auth/login — admin sign-in.
 * Per-IP rate limit (brute force) on top of the per-account lockout in the
 * service layer. Sets HttpOnly session + readable CSRF cookie on success.
 */
export const POST = withErrors(async (request: Request) => {
  const ip = clientKey(request);
  enforceRateLimit(`login:${ip}`, {
    name: "auth:login",
    windowMs: 15 * 60 * 1000,
    max: 10,
  });
  const input = parseOrThrow(loginSchema, await request.json().catch(() => null));
  const meta = await getRequestMeta();
  const result = await login(input, meta);
  return ok(result);
});
