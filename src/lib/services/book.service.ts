import "server-only";
import { cache } from "react";
import { cacheLife } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { notFound, conflict, badRequest } from "@/lib/errors";
import { sanitizeRichText } from "@/lib/sanitize";
import { recordAudit } from "@/lib/audit";
import { slugify } from "@/lib/utils";
import type { AuthContext } from "@/lib/auth/context";
import { escapeLike, offsetFor, pageMeta } from "@/lib/services/list";
import { seoInputSchema, statusEnum, libraryQuerySchema, listQuerySchema } from "@/lib/schemas/query";

const bookInclude = { category: { select: { slug: true, name: true } } } as const;

function libraryOrderBy(sort: "title" | "publishedAt" | "relevance") {
  switch (sort) {
    case "title":
      return [{ title: "asc" as const }];
    case "publishedAt":
      return [
        { publishedAt: { sort: "desc" as const, nulls: "last" as const } },
        { title: "asc" as const },
      ];
    default:
      return [{ isFeatured: "desc" as const }, { updatedAt: "desc" as const }];
  }
}

// ─────────────────────── public ───────────────────────

export async function listPublishedBooks(query: z.infer<typeof libraryQuerySchema>) {
  "use cache";
  cacheLife("hours");
  const where = {
    status: "PUBLISHED" as const,
    deletedAt: null,
    ...(query.language ? { language: query.language } : {}),
    ...(query.category ? { category: { slug: query.category } } : {}),
    ...(query.author ? { authorAttributed: { contains: escapeLike(query.author) } } : {}),
    ...(query.q
      ? {
          OR: [
            { title: { contains: escapeLike(query.q) } },
            { authorAttributed: { contains: escapeLike(query.q) } },
            { description: { contains: escapeLike(query.q) } },
          ],
        }
      : {}),
  };
  const [total, items] = await Promise.all([
    prisma.book.count({ where }),
    prisma.book.findMany({
      where,
      include: bookInclude,
      orderBy: libraryOrderBy(query.sort),
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) };
}

export const getPublishedBook = cache(async (slug: string) => {
  "use cache";
  cacheLife("hours");
  const book = await prisma.book.findFirst({
    where: { slug, status: "PUBLISHED", deletedAt: null },
    include: bookInclude,
  });
  if (!book) return null;
  const related = await prisma.book.findMany({
    where: {
      status: "PUBLISHED",
      deletedAt: null,
      id: { not: book.id },
      OR: [
        ...(book.categoryId ? [{ categoryId: book.categoryId }] : []),
        { language: book.language },
      ],
    },
    select: { slug: true, title: true, authorAttributed: true, coverUrl: true, language: true },
    take: 4,
  });
  return { ...book, related };
});

export const listFeaturedBooks = cache(async (take = 4) => {
  "use cache";
  cacheLife("hours");
  return prisma.book.findMany({
    where: { status: "PUBLISHED", deletedAt: null },
    include: bookInclude,
    orderBy: [{ isFeatured: "desc" }, { updatedAt: "desc" }],
    take,
  });
});

export const listBookCategories = cache(async () => {
  "use cache";
  cacheLife("hours");
  return prisma.bookCategory.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { books: { where: { status: "PUBLISHED", deletedAt: null } } } } },
  });
});

export const listBookLanguages = cache(async () => {
  "use cache";
  cacheLife("hours");
  const rows = await prisma.book.findMany({
    where: { status: "PUBLISHED", deletedAt: null },
    distinct: ["language"],
    select: { language: true },
    orderBy: { language: "asc" },
  });
  return rows.map((r) => r.language);
});

// ─────────────────────── admin ───────────────────────

export async function listBooksAdmin(query: z.infer<typeof listQuerySchema> & { status?: string }) {
  const where = {
    deletedAt: null,
    ...(query.status && query.status !== "ALL" ? { status: query.status as never } : {}),
    ...(query.q
      ? {
          OR: [
            { title: { contains: escapeLike(query.q) } },
            { authorAttributed: { contains: escapeLike(query.q) } },
          ],
        }
      : {}),
  };
  const [total, items] = await Promise.all([
    prisma.book.count({ where }),
    prisma.book.findMany({
      where,
      include: bookInclude,
      orderBy: [{ updatedAt: "desc" }],
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) };
}

export async function getBookAdmin(id: string) {
  const book = await prisma.book.findFirst({ where: { OR: [{ id }, { slug: id }], deletedAt: null } });
  if (!book) throw notFound("Book not found");
  return book;
}

export const bookInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((v) => (v ? slugify(v) : undefined)),
  title: z.string().trim().min(1, "Title is required").max(300),
  authorAttributed: z.string().trim().max(200).optional().nullable(),
  language: z.string().trim().max(30).default("en"),
  publishedYear: z.number().int().min(1000).max(2100).nullable().optional(),
  pageCount: z.number().int().min(1).max(20_000).nullable().optional(),
  description: z.string().max(200_000).optional().nullable(),
  coverUrl: z.string().trim().max(500).optional().nullable(),
  fileUrl: z.string().trim().max(500).optional().nullable(),
  filePagesNote: z.string().trim().max(300).optional().nullable(),
  categorySlug: z.string().trim().max(80).optional().nullable(),
  readOnline: z.boolean().default(true),
  downloadAllowed: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  status: statusEnum.default("DRAFT"),
  ...seoInputSchema.shape,
});

export type BookInput = z.infer<typeof bookInputSchema>;

async function ensureSlugFree(slug: string, ignoreId?: string) {
  const existing = await prisma.book.findUnique({ where: { slug } });
  if (existing && existing.id !== ignoreId) throw conflict(`Slug "/${slug}" is already in use`);
}

async function resolveCategoryId(categorySlug?: string | null): Promise<string | null> {
  if (!categorySlug) return null;
  const cat = await prisma.bookCategory.findUnique({ where: { slug: categorySlug } });
  if (!cat) throw badRequest(`Unknown book category: ${categorySlug}`);
  return cat.id;
}

export async function createBook(ctx: AuthContext, input: unknown, meta = {}) {
  const data = bookInputSchema.parse(input);
  const slug = data.slug ?? slugify(data.title);
  if (!slug) throw badRequest("Could not derive a slug");
  await ensureSlugFree(slug);
  const categoryId = await resolveCategoryId(data.categorySlug);
  const book = await prisma.book.create({
    data: {
      slug,
      title: data.title,
      authorAttributed: data.authorAttributed ?? null,
      language: data.language,
      publishedYear: data.publishedYear ?? null,
      pageCount: data.pageCount ?? null,
      description: data.description ? sanitizeRichText(data.description) : null,
      coverUrl: data.coverUrl ?? null,
      fileUrl: data.fileUrl ?? null,
      filePagesNote: data.filePagesNote ?? null,
      categoryId,
      readOnline: data.readOnline,
      downloadAllowed: data.downloadAllowed,
      isFeatured: data.isFeatured,
      sortOrder: data.sortOrder,
      status: data.status,
      publishedAt: data.status === "PUBLISHED" ? new Date() : null,
      seoTitle: data.seoTitle ?? null,
      seoDescription: data.seoDescription ?? null,
      seoImage: data.seoImage ?? null,
    },
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "book.create", resourceType: "book", resourceId: book.id,
    metadata: { slug: book.slug }, ...meta,
  });
  return book;
}

export async function updateBook(ctx: AuthContext, id: string, input: unknown, meta = {}) {
  const existing = await getBookAdmin(id);
  const data = bookInputSchema.partial().parse(input);
  const slug = data.slug ?? existing.slug;
  await ensureSlugFree(slug, existing.id);
  const categoryId = data.categorySlug !== undefined ? await resolveCategoryId(data.categorySlug) : undefined;
  const statusChanged = data.status !== undefined && data.status !== existing.status;
  const updated = await prisma.book.update({
    where: { id: existing.id },
    data: {
      slug,
      title: data.title,
      authorAttributed: data.authorAttributed === undefined ? undefined : data.authorAttributed,
      language: data.language,
      publishedYear: data.publishedYear === undefined ? undefined : data.publishedYear,
      pageCount: data.pageCount === undefined ? undefined : data.pageCount,
      description: data.description === undefined ? undefined : data.description ? sanitizeRichText(data.description) : null,
      coverUrl: data.coverUrl === undefined ? undefined : data.coverUrl,
      fileUrl: data.fileUrl === undefined ? undefined : data.fileUrl,
      filePagesNote: data.filePagesNote === undefined ? undefined : data.filePagesNote,
      categoryId,
      readOnline: data.readOnline,
      downloadAllowed: data.downloadAllowed,
      isFeatured: data.isFeatured,
      sortOrder: data.sortOrder,
      status: data.status,
      publishedAt: statusChanged && data.status === "PUBLISHED" && !existing.publishedAt ? new Date() : undefined,
      seoTitle: data.seoTitle === undefined ? undefined : data.seoTitle,
      seoDescription: data.seoDescription === undefined ? undefined : data.seoDescription,
      seoImage: data.seoImage === undefined ? undefined : data.seoImage,
    },
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "book.update", resourceType: "book", resourceId: updated.id,
    metadata: { slug: updated.slug, fields: Object.keys(data) }, ...meta,
  });
  return updated;
}

export async function deleteBook(ctx: AuthContext, id: string, meta = {}) {
  const existing = await getBookAdmin(id);
  await prisma.book.update({ where: { id: existing.id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "book.delete", resourceType: "book", resourceId: existing.id,
    metadata: { slug: existing.slug, soft: true }, ...meta,
  });
}

export async function restoreBook(ctx: AuthContext, id: string, meta = {}) {
  const existing = await prisma.book.findFirst({ where: { id, deletedAt: { not: null } } });
  if (!existing) throw notFound("Deleted book not found");
  await prisma.book.update({ where: { id }, data: { deletedAt: null, status: "DRAFT" } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "book.restore", resourceType: "book", resourceId: id, ...meta,
  });
  return existing;
}

// categories
export async function listBookCategoriesAdmin() {
  return prisma.bookCategory.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { books: true } } } });
}

export async function upsertBookCategory(ctx: AuthContext, input: { id?: string; name: string; sortOrder?: number }) {
  const slug = slugify(input.name);
  if (!slug) throw badRequest("Category name is required");
  const data = { name: input.name.trim(), slug, sortOrder: input.sortOrder ?? 0 };
  const row = input.id
    ? await prisma.bookCategory.update({ where: { id: input.id }, data })
    : await prisma.bookCategory.upsert({ where: { slug }, update: data, create: data });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "book_category.save", resourceType: "book_category", resourceId: row.id,
  });
  return row;
}

export async function deleteBookCategory(ctx: AuthContext, id: string) {
  const existing = await prisma.bookCategory.findUnique({ where: { id }, include: { _count: { select: { books: true } } } });
  if (!existing) throw notFound("Category not found");
  if (existing._count.books > 0) throw conflict("Category still has books. Reassign them first.");
  await prisma.bookCategory.delete({ where: { id } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "book_category.delete", resourceType: "book_category", resourceId: id,
  });
}
