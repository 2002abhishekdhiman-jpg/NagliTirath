import { z } from "zod";

/** Common list query: page/pageSize/q. */
export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
  q: z.string().trim().max(200).optional(),
});

export type ListQuery = z.infer<typeof listQuerySchema>;

export const contentStatusQuery = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED", "ALL"]).default("ALL");

/** Library filters. */
export const libraryQuerySchema = listQuerySchema.extend({
  language: z.string().trim().max(30).optional(),
  category: z.string().trim().max(80).optional(),
  author: z.string().trim().max(120).optional(),
  sort: z.enum(["title", "publishedAt", "relevance"]).default("relevance"),
});

export type LibraryQuery = z.infer<typeof libraryQuerySchema>;

/** Article filters. */
export const articleQuerySchema = listQuerySchema.extend({
  category: z.string().trim().max(80).optional(),
  tag: z.string().trim().max(80).optional(),
  language: z.string().trim().max(30).optional(),
});

export type ArticleQuery = z.infer<typeof articleQuerySchema>;

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1, "Enter a search term").max(200),
  type: z.enum(["all", "pages", "articles", "gurus", "ashrams", "teachings", "books", "events", "audio", "video"]).default("all"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;

/** Standard page metadata shared by content DTOs. */
export const seoInputSchema = z.object({
  seoTitle: z.string().trim().max(70).optional().nullable(),
  seoDescription: z.string().trim().max(170).optional().nullable(),
  seoImage: z.string().trim().max(500).optional().nullable(),
});

export type SeoInput = z.infer<typeof seoInputSchema>;

export const statusEnum = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]);
export const eventStatusEnum = z.enum(["DRAFT", "PUBLISHED", "CANCELLED"]);
