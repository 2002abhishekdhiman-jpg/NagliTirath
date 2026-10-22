import "server-only";
import { withErrors, ok } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf } from "@/lib/auth/session";
import { deleteCategory } from "@/lib/services/article.service";

/** DELETE /api/v1/admin/articles/categories/[id] — delete an empty category. */
export const DELETE = withErrors(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const auth = await requirePermission("articles.update");
  await assertCsrf(request);
  const id = decodeURIComponent((await ctx.params).id);
  await deleteCategory(auth, id);
  return ok({ deleted: true });
});
