import "server-only";
import { adminItem, adminUpdate, adminDelete } from "@/lib/api/factory";
import { getArticleAdmin, updateArticle, deleteArticle } from "@/lib/services/article.service";

/** GET /api/v1/admin/articles/[id] — full article record. */
export const GET = adminItem("articles.read", getArticleAdmin);

/** PATCH /api/v1/admin/articles/[id] — update an article. */
export const PATCH = adminUpdate("articles.update", updateArticle);

/** DELETE /api/v1/admin/articles/[id] — soft delete. */
export const DELETE = adminDelete("articles.delete", deleteArticle);
