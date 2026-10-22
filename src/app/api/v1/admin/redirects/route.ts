import "server-only";
import { withErrors, ok } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { parseBody } from "@/lib/api/factory";
import { listRedirects, upsertRedirect } from "@/lib/services/redirect.service";

/** GET /api/v1/admin/redirects — all redirects (optional ?q= filter). */
export const GET = withErrors(async (request: Request) => {
  await requirePermission("redirects.manage");
  const q = new URL(request.url).searchParams.get("q")?.trim() || undefined;
  return ok(await listRedirects(q));
});

/** POST /api/v1/admin/redirects — create or update a redirect. */
export const POST = withErrors(async (request: Request) => {
  const ctx = await requirePermission("redirects.manage");
  await assertCsrf(request);
  const input = await parseBody(request);
  const meta = await getRequestMeta();
  const row = await upsertRedirect(ctx, input, meta);
  return ok(row, { status: 201 });
});
