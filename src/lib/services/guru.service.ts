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
import { seoInputSchema, statusEnum, listQuerySchema } from "@/lib/schemas/query";

const guruInclude = {
  teachings: {
    where: { status: "PUBLISHED", deletedAt: null },
    select: { slug: true, title: true, summary: true },
    orderBy: { publishedAt: "desc" as const },
    take: 6,
  },
} as const;

// ─────────────────────── public ───────────────────────

export const listPublishedGurus = cache(async (opts: { featuredOnly?: boolean } = {}) => {
  "use cache";
  cacheLife("hours");
  return prisma.guru.findMany({
    where: { status: "PUBLISHED", deletedAt: null, ...(opts.featuredOnly ? { isFeatured: true } : {}) },
    include: guruInclude,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
});

export const getPublishedGuru = cache(async (slug: string) => {
  "use cache";
  cacheLife("hours");
  return prisma.guru.findFirst({
    where: { slug, status: "PUBLISHED", deletedAt: null },
    include: guruInclude,
  });
});

// ─────────────────────── admin ───────────────────────

export async function listGurusAdmin(query: z.infer<typeof listQuerySchema> & { status?: string }) {
  const where = {
    deletedAt: null,
    ...(query.status && query.status !== "ALL" ? { status: query.status as never } : {}),
    ...(query.q
      ? {
          OR: [
            { name: { contains: escapeLike(query.q) } },
            { slug: { contains: escapeLike(query.q) } },
          ],
        }
      : {}),
  };
  const [total, items] = await Promise.all([
    prisma.guru.count({ where }),
    prisma.guru.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) };
}

export async function getGuruAdmin(id: string) {
  const guru = await prisma.guru.findFirst({ where: { OR: [{ id }, { slug: id }], deletedAt: null } });
  if (!guru) throw notFound("Guru not found");
  return guru;
}

export const guruInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((v) => (v ? slugify(v) : undefined)),
  name: z.string().trim().min(1, "Name is required").max(200),
  title: z.string().trim().max(300).optional().nullable(),
  portraitUrl: z.string().trim().max(500).optional().nullable(),
  shortBio: z.string().trim().max(1000).optional().nullable(),
  biography: z.string().max(300_000).optional().nullable(),
  periodLabel: z.string().trim().max(120).optional().nullable(),
  isFeatured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  status: statusEnum.default("DRAFT"),
  ...seoInputSchema.shape,
});

export type GuruInput = z.infer<typeof guruInputSchema>;

async function ensureSlugFree(slug: string, ignoreId?: string) {
  const existing = await prisma.guru.findUnique({ where: { slug } });
  if (existing && existing.id !== ignoreId) throw conflict(`Slug "/${slug}" is already in use`);
}

export async function createGuru(ctx: AuthContext, input: unknown, meta = {}) {
  const data = guruInputSchema.parse(input);
  const slug = data.slug ?? slugify(data.name);
  if (!slug) throw badRequest("Could not derive a slug from the name");
  await ensureSlugFree(slug);
  const guru = await prisma.guru.create({
    data: {
      slug,
      name: data.name,
      title: data.title ?? null,
      portraitUrl: data.portraitUrl ?? null,
      shortBio: data.shortBio ?? null,
      biography: data.biography ? sanitizeRichText(data.biography) : null,
      periodLabel: data.periodLabel ?? null,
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
    action: "guru.create", resourceType: "guru", resourceId: guru.id,
    metadata: { slug: guru.slug }, ...meta,
  });
  return guru;
}

export async function updateGuru(ctx: AuthContext, id: string, input: unknown, meta = {}) {
  const existing = await getGuruAdmin(id);
  const data = guruInputSchema.partial().parse(input);
  const slug = data.slug ?? existing.slug;
  await ensureSlugFree(slug, existing.id);
  const statusChanged = data.status !== undefined && data.status !== existing.status;
  const updated = await prisma.guru.update({
    where: { id: existing.id },
    data: {
      slug,
      name: data.name,
      title: data.title === undefined ? undefined : data.title,
      portraitUrl: data.portraitUrl === undefined ? undefined : data.portraitUrl,
      shortBio: data.shortBio === undefined ? undefined : data.shortBio,
      biography: data.biography === undefined ? undefined : data.biography ? sanitizeRichText(data.biography) : null,
      periodLabel: data.periodLabel === undefined ? undefined : data.periodLabel,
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
    action: "guru.update", resourceType: "guru", resourceId: updated.id,
    metadata: { slug: updated.slug, fields: Object.keys(data) }, ...meta,
  });
  return updated;
}

export async function deleteGuru(ctx: AuthContext, id: string, meta = {}) {
  const existing = await getGuruAdmin(id);
  await prisma.guru.update({ where: { id: existing.id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "guru.delete", resourceType: "guru", resourceId: existing.id,
    metadata: { slug: existing.slug, soft: true }, ...meta,
  });
}

export async function restoreGuru(ctx: AuthContext, id: string, meta = {}) {
  const existing = await prisma.guru.findFirst({ where: { id, deletedAt: { not: null } } });
  if (!existing) throw notFound("Deleted guru not found");
  await prisma.guru.update({ where: { id }, data: { deletedAt: null, status: "DRAFT" } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "guru.restore", resourceType: "guru", resourceId: id, ...meta,
  });
  return existing;
}
