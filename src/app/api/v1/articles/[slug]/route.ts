import { publicItem } from "@/lib/api/factory";
import { getPublishedArticle } from "@/lib/services/article.service";

/** GET /api/v1/articles/[slug] — published article by slug. */
export const GET = publicItem(getPublishedArticle);
