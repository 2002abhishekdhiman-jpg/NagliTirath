import { z } from "zod";
import { publicList } from "@/lib/api/factory";
import { listArticleCategories } from "@/lib/services/article.service";

/** GET /api/v1/articles/categories — article categories with article counts. */
export const GET = publicList(z.object({}), () => listArticleCategories());
