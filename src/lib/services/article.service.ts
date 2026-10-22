import "server-only";
import { cache } from "react";
import { cacheLife } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { notFound, conflict, badRequest } from "@/lib/errors";
import { sanitizeRichText } from "@/lib/sanitize";
import { recordAudit } from "@/lib/audit";
import { slugify, excerpt } from "@/lib/utils";
import type { AuthContext } from "@/lib/auth/context";
import { escapeLike, offsetFor, pageMeta } from "@/lib/services/list";
import { seoInputSchema, statusEnum, articleQuerySchema } from "@/lib/schemas/query";

const articleInclude = {
  category: { select: { slug: true, name: true } },
  tags: { select: { slug: true, name: true } },
} as const;

// ─────────────────────── public queries ───────────────────────

export async function listPublishedArticles(query: z.infer<typeof articleQuerySchema>) {
  "use cache";
  cacheLife("hours");
  const where = {
    status: "PUBLISHED" as const,
    deletedAt: null,
    ...(query.language ? { language: query.language } : {}),
    ...(query.category ? { category: { slug: query.category } } : {}),
    ...(query.tag ? { tags: { some: { slug: query.tag } } } : {}),
    ...(query.q
      ? {
          OR: [
            { title: { contains: escapeLike(query.q) } },
            { excerpt: { contains: escapeLike(query.q) } },
          ],
        }
      : {}),
  };
  const [total, items] = await Promise.all([
    prisma.article.count({ where }),
    prisma.article.findMany({
      where,
      include: articleInclude,
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) };
}

export const getPublishedArticle = cache(async (slug: string) => {
  "use cache";
  cacheLife("hours");
  const article = await prisma.article.findFirst({
    where: { slug, status: "PUBLISHED", deletedAt: null },
    include: articleInclude,
  });
  if (!article) return null;
  const related = await prisma.article.findMany({
    where: {
      status: "PUBLISHED",
      deletedAt: null,
      id: { not: article.id },
      ...(article.categoryId ? { categoryId: article.categoryId } : {}),
    },
    select: { slug: true, title: true, excerpt: true, coverUrl: true, publishedAt: true },
    orderBy: { publishedAt: "desc" },
    take: 3,
  });
  return { ...article, related };
});

export const listArticleCategories = cache(async () => {
  "use cache";
  cacheLife("hours");
  return prisma.articleCategory.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { articles: { where: { status: "PUBLISHED", deletedAt: null } } } } },
  });
});

// ─────────────────────── admin ───────────────────────

export const articleAdminSelect = {
  id: true,
  slug: true,
  title: true,
  excerpt: true,
  status: true,
  publishedAt: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
  authorName: true,
  coverUrl: true,
  categoryId: true,
  language: true,
} as const;

export async function listArticlesAdmin(query: z.infer<typeof articleQuerySchema> & { status?: string }) {
  const where = {
    deletedAt: null,
    ...(query.status && query.status !== "ALL" ? { status: query.status as never } : {}),
    ...(query.category ? { category: { slug: query.category } } : {}),
    ...(query.q
      ? {
          OR: [
            { title: { contains: escapeLike(query.q) } },
            { slug: { contains: escapeLike(query.q) } },
          ],
        }
      : {}),
  };
  const [total, items] = await Promise.all([
    prisma.article.count({ where }),
    prisma.article.findMany({
      where,
      include: articleInclude,
      orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) };
}

export async function getArticleAdmin(id: string) {
  const article = await prisma.article.findFirst({
    where: { OR: [{ id }, { slug: id }], deletedAt: null },
    include: articleInclude,
  });
  if (!article) throw notFound("Article not found");
  return article;
}

export const articleInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((v) => (v ? slugify(v) : undefined)),
  title: z.string().trim().min(1, "Title is required").max(300),
  excerpt: z.string().trim().max(500).optional().nullable(),
  body: z.string().max(400_000).default(""),
  authorName: z.string().trim().max(120).optional().nullable(),
  coverUrl: z.string().trim().max(500).optional().nullable(),
  readingMinutes: z.number().int().min(1).max(600).optional().nullable(),
  categorySlug: z.string().trim().max(80).optional().nullable(),
  tagSlugs: z.array(z.string().trim().max(80)).max(10).default([]),
  language: z.string().trim().max(30).default("en"),
  status: statusEnum.default("DRAFT"),
  legacyUrl: z.string().trim().max(500).optional().nullable(),
  ...seoInputSchema.shape,
});

export type ArticleInput = z.infer<typeof articleInputSchema>;

async function ensureSlugFree(slug: string, ignoreId?: string) {
  const existing = await prisma.article.findUnique({ where: { slug } });
  if (existing && existing.id !== ignoreId) {
    throw conflict(`An article with the slug "/${slug}" already exists`);
  }
}

export async function createArticle(ctx: AuthContext, input: unknown, meta = {}) {
  const data = articleInputSchema.parse(input);
  const slug = data.slug ?? slugify(data.title);
  if (!slug) throw badRequest("Could not derive a slug from the title");
  await ensureSlugFree(slug);
  const body = sanitizeRichText(data.body);
  let categoryId: string | null = null;
  if (data.categorySlug) {
    const cat = await prisma.articleCategory.findUnique({ where: { slug: data.categorySlug } });
    if (!cat) throw badRequest(`Unknown category: ${data.categorySlug}`);
    categoryId = cat.id;
  }
  const tags = data.tagSlugs.length
    ? await prisma.articleTag.findMany({ where: { slug: { in: data.tagSlugs } } })
    : [];
  const article = await prisma.article.create({
    data: {
      slug,
      title: data.title,
      excerpt: data.excerpt ?? excerpt(body, 240),
      body,
      authorName: data.authorName ?? null,
      coverUrl: data.coverUrl ?? null,
      readingMinutes: data.readingMinutes ?? null,
      categoryId,
      language: data.language,
      status: data.status,
      publishedAt: data.status === "PUBLISHED" ? new Date() : null,
      legacyUrl: data.legacyUrl ?? null,
      seoTitle: data.seoTitle ?? null,
      seoDescription: data.seoDescription ?? null,
      seoImage: data.seoImage ?? null,
      tags: { connect: tags.map((t) => ({ id: t.id })) },
    },
    include: articleInclude,
  });
  await recordAudit({
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "article.create",
    resourceType: "article",
    resourceId: article.id,
    metadata: { slug: article.slug },
    ...meta,
  });
  return article;
}

export async function updateArticle(ctx: AuthContext, id: string, input: unknown, meta = {}) {
  const existing = await getArticleAdmin(id);
  const data = articleInputSchema.partial().parse(input);
  const slug = data.slug ?? existing.slug;
  await ensureSlugFree(slug, existing.id);
  const body = data.body !== undefined ? sanitizeRichText(data.body) : undefined;
  let categoryId: string | null | undefined;
  if (data.categorySlug !== undefined) {
    if (data.categorySlug) {
      const cat = await prisma.articleCategory.findUnique({ where: { slug: data.categorySlug } });
      if (!cat) throw badRequest(`Unknown category: ${data.categorySlug}`);
      categoryId = cat.id;
    } else {
      categoryId = null;
    }
  }
  const statusChanged = data.status !== undefined && data.status !== existing.status;
  const updated = await prisma.article.update({
    where: { id: existing.id },
    data: {
      slug,
      title: data.title,
      excerpt: data.excerpt === undefined ? undefined : data.excerpt,
      body,
      authorName: data.authorName === undefined ? undefined : data.authorName,
      coverUrl: data.coverUrl === undefined ? undefined : data.coverUrl,
      readingMinutes: data.readingMinutes === undefined ? undefined : data.readingMinutes,
      categoryId,
      language: data.language,
      status: data.status,
      legacyUrl: data.legacyUrl === undefined ? undefined : data.legacyUrl,
      seoTitle: data.seoTitle === undefined ? undefined : data.seoTitle,
      seoDescription: data.seoDescription === undefined ? undefined : data.seoDescription,
      seoImage: data.seoImage === undefined ? undefined : data.seoImage,
      publishedAt:
        statusChanged && data.status === "PUBLISHED" && !existing.publishedAt
          ? new Date()
          : undefined,
      ...(data.tagSlugs
        ? {
            tags: { set: [] },
          }
        : {}),
    },
    include: articleInclude,
  });
  if (data.tagSlugs) {
    const tags = await prisma.articleTag.findMany({ where: { slug: { in: data.tagSlugs } } });
    await prisma.article.update({
      where: { id: updated.id },
      data: { tags: { connect: tags.map((t) => ({ id: t.id })) } },
    });
  }
  await recordAudit({
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "article.update",
    resourceType: "article",
    resourceId: updated.id,
    metadata: { slug: updated.slug, fields: Object.keys(data) },
    ...meta,
  });
  return updated;
}

export async function deleteArticle(ctx: AuthContext, id: string, meta = {}) {
  const existing = await getArticleAdmin(id);
  await prisma.article.update({
    where: { id: existing.id },
    data: { deletedAt: new Date(), status: "ARCHIVED" },
  });
  await recordAudit({
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "article.delete",
    resourceType: "article",
    resourceId: existing.id,
    metadata: { slug: existing.slug, soft: true },
    ...meta,
  });
}

export async function restoreArticle(ctx: AuthContext, id: string, meta = {}) {
  const existing = await prisma.article.findFirst({ where: { id, deletedAt: { not: null } } });
  if (!existing) throw notFound("Deleted article not found");
  await prisma.article.update({ where: { id }, data: { deletedAt: null, status: "DRAFT" } });
  await recordAudit({
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "article.restore",
    resourceType: "article",
    resourceId: id,
    ...meta,
  });
  return existing;
}

// categories / tags management
export async function listTags() {
  return prisma.articleTag.findMany({ orderBy: { name: "asc" } });
}

export async function ensureTag(name: string) {
  const slug = slugify(name);
  const existing = await prisma.articleTag.findUnique({ where: { slug } });
  if (existing) return existing;
  return prisma.articleTag.create({ data: { slug, name: name.trim() } });
}

export async function ensureCategory(name: string) {
  const slug = slugify(name);
  const existing = await prisma.articleCategory.findUnique({ where: { slug } });
  if (existing) return existing;
  return prisma.articleCategory.create({ data: { slug, name: name.trim() } });
}

export async function upsertCategory(
  ctx: AuthContext,
  input: { id?: string; name: string; description?: string | null }
) {
  const slug = slugify(input.name);
  if (!slug) throw badRequest("Category name is required");
  const data = { name: input.name.trim(), slug, description: input.description ?? null };
  const row = input.id
    ? await prisma.articleCategory.update({ where: { id: input.id }, data })
    : await prisma.articleCategory.upsert({ where: { slug }, update: data, create: data });
  await recordAudit({
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: input.id ? "article_category.update" : "article_category.create",
    resourceType: "article_category",
    resourceId: row.id,
    ...{},
  });
  return row;
}

export async function deleteCategory(ctx: AuthContext, id: string) {
  const existing = await prisma.articleCategory.findUnique({ where: { id }, include: { _count: { select: { articles: true } } } });
  if (!existing) throw notFound("Category not found");
  if (existing._count.articles > 0) {
    throw conflict("Category still has articles. Reassign them first.");
  }
  await prisma.articleCategory.delete({ where: { id } });
  await recordAudit({
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "article_category.delete",
    resourceType: "article_category",
    resourceId: id,
  });
}
