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
import { escapeLike, offsetFor, pageMeta, type PageMeta } from "@/lib/services/list";
import { seoInputSchema, statusEnum, listQuerySchema } from "@/lib/schemas/query";

// ─────────────────────── public queries ───────────────────────

/** Published page by slug (cached; prerender-safe under cacheComponents). */
export const getPublishedPage = cache(async (slug: string) => {
  "use cache";
  cacheLife("hours");
  return prisma.page.findFirst({
    where: { slug, status: "PUBLISHED", deletedAt: null },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      body: true,
      seoTitle: true,
      seoDescription: true,
      seoImage: true,
      updatedAt: true,
    },
  });
});

export const listPublishedPages = cache(async () => {
  "use cache";
  cacheLife("hours");
  return prisma.page.findMany({
    where: { status: "PUBLISHED", deletedAt: null, showInSitemap: true },
    select: { slug: true, title: true, description: true },
    orderBy: { sortOrder: "asc" },
  });
});

// ─────────────────────── admin queries ───────────────────────

export const pageAdminSelect = {
  id: true,
  slug: true,
  title: true,
  description: true,
  template: true,
  status: true,
  publishedAt: true,
  sortOrder: true,
  updatedAt: true,
  createdAt: true,
  deletedAt: true,
  seoTitle: true,
  seoDescription: true,
} as const;

export async function listPagesAdmin(query: z.infer<typeof listQuerySchema> & { status?: string }) {
  const where = {
    deletedAt: null,
    ...(query.status && query.status !== "ALL" ? { status: query.status as never } : {}),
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
    prisma.page.count({ where }),
    prisma.page.findMany({
      where,
      select: pageAdminSelect,
      orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) satisfies PageMeta };
}

export async function getPageAdmin(id: string) {
  const page = await prisma.page.findFirst({
    where: { OR: [{ id }, { slug: id }], deletedAt: null },
  });
  if (!page) throw notFound("Page not found");
  return page;
}

export async function listPageRevisions(pageId: string) {
  return prisma.pageRevision.findMany({
    where: { pageId },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: { id: true, title: true, editorId: true, createdAt: true },
  });
}

// ─────────────────────── mutations ───────────────────────

export const pageInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((v) => (v ? slugify(v) : undefined)),
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().trim().max(300).optional().nullable(),
  body: z.string().max(400_000).default(""),
  template: z.string().trim().max(40).default("standard"),
  status: statusEnum.default("DRAFT"),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  showInSitemap: z.boolean().default(true),
  ...seoInputSchema.shape,
});

export type PageInput = z.infer<typeof pageInputSchema>;

async function ensureSlugFree(slug: string, ignoreId?: string) {
  const existing = await prisma.page.findUnique({ where: { slug } });
  if (existing && existing.id !== ignoreId) {
    throw conflict(`A page with the slug "/${slug}" already exists`);
  }
}

async function saveRevision(
  pageId: string,
  data: { title: string; body: string },
  editorId: string | null
) {
  const count = await prisma.pageRevision.count({ where: { pageId } });
  if (count >= 30) {
    const oldest = await prisma.pageRevision.findFirst({
      where: { pageId },
      orderBy: { createdAt: "asc" },
    });
    if (oldest) await prisma.pageRevision.delete({ where: { id: oldest.id } });
  }
  await prisma.pageRevision.create({
    data: { pageId, title: data.title, body: data.body, editorId },
  });
}

export async function createPage(ctx: AuthContext, input: unknown, meta = {}) {
  const data = pageInputSchema.parse(input);
  const slug = data.slug ?? slugify(data.title);
  if (!slug) throw badRequest("Could not derive a slug from the title");
  await ensureSlugFree(slug);
  const cleanBody = sanitizeRichText(data.body ?? "");
  const page = await prisma.page.create({
    data: {
      slug,
      title: data.title,
      description: data.description ?? null,
      body: cleanBody,
      template: data.template,
      status: data.status,
      publishedAt: data.status === "PUBLISHED" ? new Date() : null,
      sortOrder: data.sortOrder,
      showInSitemap: data.showInSitemap,
      seoTitle: data.seoTitle ?? null,
      seoDescription: data.seoDescription ?? null,
      seoImage: data.seoImage ?? null,
    },
  });
  await saveRevision(page.id, { title: page.title, body: cleanBody }, ctx.user.id);
  await recordAudit({
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "page.create",
    resourceType: "page",
    resourceId: page.id,
    metadata: { slug: page.slug },
    ...meta,
  });
  return page;
}

export async function updatePage(ctx: AuthContext, id: string, input: unknown, meta = {}) {
  const existing = await getPageAdmin(id);
  const data = pageInputSchema.partial().parse(input);
  const slug = data.slug ?? existing.slug;
  await ensureSlugFree(slug, existing.id);
  const cleanBody = data.body !== undefined ? sanitizeRichText(data.body) : undefined;
  const statusChanged = data.status !== undefined && data.status !== existing.status;
  const updated = await prisma.page.update({
    where: { id: existing.id },
    data: {
      slug,
      title: data.title,
      description: data.description === undefined ? undefined : data.description,
      body: cleanBody,
      template: data.template,
      status: data.status,
      sortOrder: data.sortOrder,
      showInSitemap: data.showInSitemap,
      seoTitle: data.seoTitle === undefined ? undefined : data.seoTitle,
      seoDescription: data.seoDescription === undefined ? undefined : data.seoDescription,
      seoImage: data.seoImage === undefined ? undefined : data.seoImage,
      publishedAt:
        statusChanged && data.status === "PUBLISHED" && !existing.publishedAt
          ? new Date()
          : statusChanged && data.status !== "PUBLISHED"
            ? existing.publishedAt
            : undefined,
    },
  });
  if (data.title !== undefined || cleanBody !== undefined) {
    await saveRevision(updated.id, { title: updated.title, body: updated.body }, ctx.user.id);
  }
  await recordAudit({
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "page.update",
    resourceType: "page",
    resourceId: updated.id,
    metadata: { slug: updated.slug, fields: Object.keys(data) },
    ...meta,
  });
  return updated;
}

/** Soft delete (recoverable trash). */
export async function deletePage(ctx: AuthContext, id: string, meta = {}) {
  const existing = await getPageAdmin(id);
  await prisma.page.update({
    where: { id: existing.id },
    data: { deletedAt: new Date(), status: "ARCHIVED" },
  });
  await recordAudit({
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "page.delete",
    resourceType: "page",
    resourceId: existing.id,
    metadata: { slug: existing.slug, soft: true },
    ...meta,
  });
}

export async function restorePage(ctx: AuthContext, id: string, meta = {}) {
  const existing = await prisma.page.findFirst({ where: { id, deletedAt: { not: null } } });
  if (!existing) throw notFound("Deleted page not found");
  await prisma.page.update({ where: { id }, data: { deletedAt: null, status: "DRAFT" } });
  await recordAudit({
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "page.restore",
    resourceType: "page",
    resourceId: id,
    metadata: { slug: existing.slug },
    ...meta,
  });
  return existing;
}

export async function listDeletedPages() {
  return prisma.page.findMany({
    where: { deletedAt: { not: null } },
    select: { id: true, slug: true, title: true, deletedAt: true },
    orderBy: { deletedAt: "desc" },
  });
}
