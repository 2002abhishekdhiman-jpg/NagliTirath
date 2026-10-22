import { z } from "zod";
import { publicList } from "@/lib/api/factory";
import { listPublishedBooks } from "@/lib/services/book.service";

/** GET /api/v1/books — published library books (paginated, filterable). */
export const GET = publicList(
  z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(12),
    q: z.string().trim().max(200).optional(),
    language: z.string().trim().max(30).optional(),
    category: z.string().trim().max(80).optional(),
    author: z.string().trim().max(120).optional(),
    sort: z.enum(["title", "publishedAt", "relevance"]).default("relevance"),
  }),
  listPublishedBooks
);
