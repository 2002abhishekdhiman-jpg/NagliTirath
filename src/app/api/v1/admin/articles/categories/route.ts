import "server-only";
import { z } from "zod";
import { withErrors, ok, parseOrThrow } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { upsertCategory } from "@/lib/services/article.service";

/** GET /api/v1/admin/articles/categories — all article categories (admin). */
export const GET = withErrors(async () => {
  await requirePermission("articles.read");
  const { listArticleCategories } = await import("@/lib/services/article.service");
  return ok(await listArticleCategories());
});

const upsertSchema = z.object({
  id: z.string().trim().max(60).optional(),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(300).nullable().optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
});

/** POST /api/v1/admin/articles/categories — create or update a category. */
export const POST = withErrors(async (request: Request) => {
  const ctx = await requirePermission("articles.update");
  await assertCsrf(request);
  await getRequestMeta();
  const input = parseOrThrow(upsertSchema, await request.json().catch(() => null));
  const category = await upsertCategory(ctx, input);
  return ok(category, { status: 201 });
});
