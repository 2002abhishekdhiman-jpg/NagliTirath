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
import { seoInputSchema, statusEnum, listQuerySchema } from "@/lib/schemas/query";

// ─────────────────────── public ───────────────────────

export async function listPublishedTeachings(query: {
  page: number;
  pageSize: number;
  q?: string;
  guru?: string;
  language?: string;
}) {
  "use cache";
  cacheLife("hours");
  const where = {
    status: "PUBLISHED" as const,
    deletedAt: null,
    ...(query.language ? { language: query.language } : {}),
    ...(query.guru ? { guru: { slug: query.guru } } : {}),
    ...(query.q
      ? {
          OR: [
            { title: { contains: escapeLike(query.q) } },
            { summary: { contains: escapeLike(query.q) } },
          ],
        }
      : {}),
  };
  const [total, items] = await Promise.all([
    prisma.teaching.count({ where }),
    prisma.teaching.findMany({
      where,
      include: { guru: { select: { slug: true, name: true, title: true } } },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) };
}

export const getPublishedTeaching = cache(async (slug: string) => {
  "use cache";
  cacheLife("hours");
  const teaching = await prisma.teaching.findFirst({
    where: { slug, status: "PUBLISHED", deletedAt: null },
    include: { guru: { select: { slug: true, name: true, title: true, portraitUrl: true } } },
  });
  if (!teaching) return null;
  const related = await prisma.teaching.findMany({
    where: { status: "PUBLISHED", deletedAt: null, id: { not: teaching.id } },
    select: { slug: true, title: true, summary: true },
    orderBy: { publishedAt: "desc" },
    take: 3,
  });
  return { ...teaching, related };
});

export const listFeaturedTeachings = cache(async (take = 3) => {
  "use cache";
  cacheLife("hours");
  return prisma.teaching.findMany({
    where: { status: "PUBLISHED", deletedAt: null },
    include: { guru: { select: { slug: true, name: true, title: true } } },
    orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
    take,
  });
});

// ─────────────────────── admin ───────────────────────

export async function listTeachingsAdmin(query: z.infer<typeof listQuerySchema> & { status?: string }) {
  const where = {
    deletedAt: null,
    ...(query.status && query.status !== "ALL" ? { status: query.status as never } : {}),
    ...(query.q ? { title: { contains: escapeLike(query.q) } } : {}),
  };
  const [total, items] = await Promise.all([
    prisma.teaching.count({ where }),
    prisma.teaching.findMany({
      where,
      include: { guru: { select: { slug: true, name: true } } },
      orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) };
}

export async function getTeachingAdmin(id: string) {
  const teaching = await prisma.teaching.findFirst({ where: { OR: [{ id }, { slug: id }], deletedAt: null } });
  if (!teaching) throw notFound("Teaching not found");
  return teaching;
}

export const teachingInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((v) => (v ? slugify(v) : undefined)),
  title: z.string().trim().min(1, "Title is required").max(300),
  summary: z.string().trim().max(800).optional().nullable(),
  body: z.string().max(400_000).default(""),
  language: z.string().trim().max(30).default("en"),
  guruId: z.string().trim().max(60).nullable().optional(),
  sourceNote: z.string().trim().max(500).optional().nullable(),
  isFeatured: z.boolean().default(false),
  status: statusEnum.default("DRAFT"),
  ...seoInputSchema.shape,
});

export type TeachingInput = z.infer<typeof teachingInputSchema>;

async function ensureSlugFree(slug: string, ignoreId?: string) {
  const existing = await prisma.teaching.findUnique({ where: { slug } });
  if (existing && existing.id !== ignoreId) throw conflict(`Slug "/${slug}" is already in use`);
}

export async function createTeaching(ctx: AuthContext, input: unknown, meta = {}) {
  const data = teachingInputSchema.parse(input);
  const slug = data.slug ?? slugify(data.title);
  if (!slug) throw badRequest("Could not derive a slug");
  await ensureSlugFree(slug);
  const body = sanitizeRichText(data.body);
  const teaching = await prisma.teaching.create({
    data: {
      slug,
      title: data.title,
      summary: data.summary ?? (excerpt(body, 240) || null),
      body,
      language: data.language,
      guruId: data.guruId || null,
      sourceNote: data.sourceNote ?? null,
      isFeatured: data.isFeatured,
      status: data.status,
      publishedAt: data.status === "PUBLISHED" ? new Date() : null,
      seoTitle: data.seoTitle ?? null,
      seoDescription: data.seoDescription ?? null,
      seoImage: data.seoImage ?? null,
    },
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "teaching.create", resourceType: "teaching", resourceId: teaching.id,
    metadata: { slug: teaching.slug }, ...meta,
  });
  return teaching;
}

export async function updateTeaching(ctx: AuthContext, id: string, input: unknown, meta = {}) {
  const existing = await getTeachingAdmin(id);
  const data = teachingInputSchema.partial().parse(input);
  const slug = data.slug ?? existing.slug;
  await ensureSlugFree(slug, existing.id);
  const statusChanged = data.status !== undefined && data.status !== existing.status;
  const updated = await prisma.teaching.update({
    where: { id: existing.id },
    data: {
      slug,
      title: data.title,
      summary: data.summary === undefined ? undefined : data.summary,
      body: data.body === undefined ? undefined : sanitizeRichText(data.body),
      language: data.language,
      guruId: data.guruId === undefined ? undefined : data.guruId || null,
      sourceNote: data.sourceNote === undefined ? undefined : data.sourceNote,
      isFeatured: data.isFeatured,
      status: data.status,
      publishedAt: statusChanged && data.status === "PUBLISHED" && !existing.publishedAt ? new Date() : undefined,
      seoTitle: data.seoTitle === undefined ? undefined : data.seoTitle,
      seoDescription: data.seoDescription === undefined ? undefined : data.seoDescription,
      seoImage: data.seoImage === undefined ? undefined : data.seoImage,
    },
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "teaching.update", resourceType: "teaching", resourceId: updated.id,
    metadata: { slug: updated.slug, fields: Object.keys(data) }, ...meta,
  });
  return updated;
}

export async function deleteTeaching(ctx: AuthContext, id: string, meta = {}) {
  const existing = await getTeachingAdmin(id);
  await prisma.teaching.update({ where: { id: existing.id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "teaching.delete", resourceType: "teaching", resourceId: existing.id,
    metadata: { slug: existing.slug, soft: true }, ...meta,
  });
}

export async function restoreTeaching(ctx: AuthContext, id: string, meta = {}) {
  const existing = await prisma.teaching.findFirst({ where: { id, deletedAt: { not: null } } });
  if (!existing) throw notFound("Deleted teaching not found");
  await prisma.teaching.update({ where: { id }, data: { deletedAt: null, status: "DRAFT" } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "teaching.restore", resourceType: "teaching", resourceId: id, ...meta,
  });
  return existing;
}
