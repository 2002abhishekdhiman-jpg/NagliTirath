import "server-only";
import { withErrors, ok, tooMany } from "@/lib/errors";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { assertSameOrigin, getRequestMeta } from "@/lib/auth/session";
import { submitContact } from "@/lib/services/contact.service";
import { logger } from "@/lib/logger";

/**
 * POST /api/v1/contact — public contact form.
 *
 * Layers: same-origin check (CSRF) → per-IP rate limit → Zod validation and
 * honeypot (in the service) → database persistence → optional email notify.
 */
export const POST = withErrors(async (request: Request) => {
  await assertSameOrigin(request);
  const ip = clientKey(request);
  const limit = rateLimit(`contact:${ip}`, {
    name: "contact",
    windowMs: 15 * 60 * 1000,
    max: 5,
  });
  if (!limit.allowed) {
    throw tooMany(
      `Too many submissions from your network. Please wait ${limit.retryAfterSeconds} second(s).`
    );
  }
  const body = await request.json().catch(() => {
    throw new Error("Invalid JSON body");
  });
  const meta = await getRequestMeta();
  const submission = await submitContact(body, meta);
  logger.info({ id: submission.id }, "contact submission stored");
  return ok({ received: true }, { status: 201 });
});
