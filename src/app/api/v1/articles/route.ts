import { z } from "zod";
import { publicList } from "@/lib/api/factory";
import { listPublishedArticles } from "@/lib/services/article.service";

/** GET /api/v1/articles — published articles (paginated, filterable). */
export const GET = publicList(
  z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(9),
    q: z.string().trim().max(200).optional(),
    category: z.string().trim().max(80).optional(),
    tag: z.string().trim().max(80).optional(),
    language: z.string().trim().max(30).optional(),
  }),
  listPublishedArticles
);
