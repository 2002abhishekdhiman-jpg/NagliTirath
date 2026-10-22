import "server-only";
import { adminList, adminCreate, adminListQuerySchema } from "@/lib/api/factory";
import { listArticlesAdmin, createArticle } from "@/lib/services/article.service";

/** GET /api/v1/admin/articles — paginated admin list. */
export const GET = adminList("articles.read", adminListQuerySchema, listArticlesAdmin);

/** POST /api/v1/admin/articles — create an article. */
export const POST = adminCreate("articles.create", createArticle);
