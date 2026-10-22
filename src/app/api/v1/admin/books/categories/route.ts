import "server-only";
import { z } from "zod";
import { withErrors, ok, parseOrThrow } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { listBookCategoriesAdmin, upsertBookCategory } from "@/lib/services/book.service";

/** GET /api/v1/admin/books/categories — all book categories (admin). */
export const GET = withErrors(async () => {
  await requirePermission("books.read");
  return ok(await listBookCategoriesAdmin());
});

const upsertSchema = z.object({
  id: z.string().trim().max(60).optional(),
  name: z.string().trim().min(1).max(120),
  sortOrder: z.number().int().min(0).max(9999).optional(),
});

/** POST /api/v1/admin/books/categories — create or update a book category. */
export const POST = withErrors(async (request: Request) => {
  const ctx = await requirePermission("books.update");
  await assertCsrf(request);
  await getRequestMeta();
  const input = parseOrThrow(upsertSchema, await request.json().catch(() => null));
  const category = await upsertBookCategory(ctx, input);
  return ok(category, { status: 201 });
});
