import "server-only";
import { withErrors, ok } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf } from "@/lib/auth/session";
import { deleteBookCategory } from "@/lib/services/book.service";

/** DELETE /api/v1/admin/books/categories/[id] — delete a book category. */
export const DELETE = withErrors(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const auth = await requirePermission("books.update");
  await assertCsrf(request);
  const id = decodeURIComponent((await ctx.params).id);
  await deleteBookCategory(auth, id);
  return ok({ deleted: true });
});
