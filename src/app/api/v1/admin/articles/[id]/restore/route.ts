import "server-only";
import { adminRestore } from "@/lib/api/factory";
import { restoreArticle } from "@/lib/services/article.service";

/** POST /api/v1/admin/articles/[id]/restore — restore a soft-deleted article. */
export const POST = adminRestore("articles.update", restoreArticle);
