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

// ─────────────────────── public ───────────────────────

export const listPublishedAshrams = cache(async () => {
  "use cache";
  cacheLife("hours");
  return prisma.ashram.findMany({
    where: { status: "PUBLISHED", deletedAt: null },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
});

export const getPublishedAshram = cache(async (slug: string) => {
  "use cache";
  cacheLife("hours");
  return prisma.ashram.findFirst({ where: { slug, status: "PUBLISHED", deletedAt: null } });
});

// ─────────────────────── admin ───────────────────────

export async function listAshramsAdmin(query: z.infer<typeof listQuerySchema> & { status?: string }) {
  const where = {
    deletedAt: null,
    ...(query.status && query.status !== "ALL" ? { status: query.status as never } : {}),
    ...(query.q ? { name: { contains: escapeLike(query.q) } } : {}),
  };
  const [total, items] = await Promise.all([
    prisma.ashram.count({ where }),
    prisma.ashram.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) };
}

export async function getAshramAdmin(id: string) {
  const ashram = await prisma.ashram.findFirst({ where: { OR: [{ id }, { slug: id }], deletedAt: null } });
  if (!ashram) throw notFound("Ashram not found");
  return ashram;
}

export const ashramInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((v) => (v ? slugify(v) : undefined)),
  name: z.string().trim().min(1, "Name is required").max(200),
  location: z.string().trim().max(300).optional().nullable(),
  address: z.string().trim().max(600).optional().nullable(),
  description: z.string().max(200_000).optional().nullable(),
  visitingInfo: z.string().max(100_000).optional().nullable(),
  directionsText: z.string().trim().max(2000).optional().nullable(),
  mapUrl: z.string().trim().max(500).optional().nullable(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  coverUrl: z.string().trim().max(500).optional().nullable(),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  status: statusEnum.default("DRAFT"),
  ...seoInputSchema.shape,
});

export type AshramInput = z.infer<typeof ashramInputSchema>;

async function ensureSlugFree(slug: string, ignoreId?: string) {
  const existing = await prisma.ashram.findUnique({ where: { slug } });
  if (existing && existing.id !== ignoreId) throw conflict(`Slug "/${slug}" is already in use`);
}

export async function createAshram(ctx: AuthContext, input: unknown, meta = {}) {
  const data = ashramInputSchema.parse(input);
  const slug = data.slug ?? slugify(data.name);
  if (!slug) throw badRequest("Could not derive a slug");
  await ensureSlugFree(slug);
  const ashram = await prisma.ashram.create({
    data: {
      slug,
      name: data.name,
      location: data.location ?? null,
      address: data.address ?? null,
      description: data.description ? sanitizeRichText(data.description) : null,
      visitingInfo: data.visitingInfo ? sanitizeRichText(data.visitingInfo) : null,
      directionsText: data.directionsText ?? null,
      mapUrl: data.mapUrl ?? null,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      coverUrl: data.coverUrl ?? null,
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
    action: "ashram.create", resourceType: "ashram", resourceId: ashram.id,
    metadata: { slug: ashram.slug }, ...meta,
  });
  return ashram;
}

export async function updateAshram(ctx: AuthContext, id: string, input: unknown, meta = {}) {
  const existing = await getAshramAdmin(id);
  const data = ashramInputSchema.partial().parse(input);
  const slug = data.slug ?? existing.slug;
  await ensureSlugFree(slug, existing.id);
  const statusChanged = data.status !== undefined && data.status !== existing.status;
  const updated = await prisma.ashram.update({
    where: { id: existing.id },
    data: {
      slug,
      name: data.name,
      location: data.location === undefined ? undefined : data.location,
      address: data.address === undefined ? undefined : data.address,
      description: data.description === undefined ? undefined : data.description ? sanitizeRichText(data.description) : null,
      visitingInfo: data.visitingInfo === undefined ? undefined : data.visitingInfo ? sanitizeRichText(data.visitingInfo) : null,
      directionsText: data.directionsText === undefined ? undefined : data.directionsText,
      mapUrl: data.mapUrl === undefined ? undefined : data.mapUrl,
      latitude: data.latitude === undefined ? undefined : data.latitude,
      longitude: data.longitude === undefined ? undefined : data.longitude,
      coverUrl: data.coverUrl === undefined ? undefined : data.coverUrl,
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
    action: "ashram.update", resourceType: "ashram", resourceId: updated.id,
    metadata: { slug: updated.slug, fields: Object.keys(data) }, ...meta,
  });
  return updated;
}

export async function deleteAshram(ctx: AuthContext, id: string, meta = {}) {
  const existing = await getAshramAdmin(id);
  await prisma.ashram.update({ where: { id: existing.id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "ashram.delete", resourceType: "ashram", resourceId: existing.id,
    metadata: { slug: existing.slug, soft: true }, ...meta,
  });
}

export async function restoreAshram(ctx: AuthContext, id: string, meta = {}) {
  const existing = await prisma.ashram.findFirst({ where: { id, deletedAt: { not: null } } });
  if (!existing) throw notFound("Deleted ashram not found");
  await prisma.ashram.update({ where: { id }, data: { deletedAt: null, status: "DRAFT" } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "ashram.restore", resourceType: "ashram", resourceId: id, ...meta,
  });
  return existing;
}
