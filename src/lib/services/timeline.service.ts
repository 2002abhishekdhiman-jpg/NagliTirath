import "server-only";
import { cache } from "react";
import { cacheLife } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { notFound, conflict, badRequest } from "@/lib/errors";
import { recordAudit } from "@/lib/audit";
import { slugify } from "@/lib/utils";
import type { AuthContext } from "@/lib/auth/context";
import { statusEnum } from "@/lib/schemas/query";

/**
 * Historical timeline entries.
 *
 * `dateLabel` must be verified text from a source (see `source`).
 * The API rejects entries without a source so fabricated dates cannot slip in.
 */

export const listPublishedTimeline = cache(async () => {
  "use cache";
  cacheLife("hours");
  return prisma.timelineEntry.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { sortOrder: "asc" },
    include: { relatedGuru: { select: { slug: true, name: true } } },
  });
});

export async function listTimelineAdmin() {
  return prisma.timelineEntry.findMany({
    orderBy: { sortOrder: "asc" },
    include: { relatedGuru: { select: { slug: true, name: true } } },
  });
}

export const timelineInputSchema = z
  .object({
    key: z
      .string()
      .trim()
      .max(120)
      .optional()
      .transform((v) => (v ? slugify(v) : undefined)),
    dateLabel: z
      .string()
      .trim()
      .min(1, "A verified date label is required (e.g. '1 February 1884')")
      .max(120),
    title: z.string().trim().min(1, "Title is required").max(200),
    description: z.string().trim().max(2000).optional().nullable(),
    mediaUrl: z.string().trim().max(500).optional().nullable(),
    source: z
      .string()
      .trim()
      .max(300)
      .min(1, "A source/reference is required for historical entries"),
    relatedGuruId: z.string().trim().max(60).nullable().optional(),
    sortOrder: z.number().int().min(0).max(9999).default(0),
    status: statusEnum.default("DRAFT"),
  })
  .superRefine((val, ctx) => {
    // Guarantee at least a non-empty source — no unsourced history.
    if (!val.source || val.source.trim().length < 3) {
      ctx.addIssue({
        code: "custom",
        path: ["source"],
        message: "Historical entries must cite a source",
      });
    }
  });

export type TimelineInput = z.infer<typeof timelineInputSchema>;

export async function createTimelineEntry(ctx: AuthContext, input: unknown, meta = {}) {
  const data = timelineInputSchema.parse(input);
  const key = data.key ?? slugify(data.title);
  if (!key) throw badRequest("Could not derive a key");
  const existing = await prisma.timelineEntry.findUnique({ where: { key } });
  if (existing) throw conflict(`Timeline key "${key}" already exists`);
  const entry = await prisma.timelineEntry.create({
    data: {
      key,
      dateLabel: data.dateLabel,
      title: data.title,
      description: data.description ?? null,
      mediaUrl: data.mediaUrl ?? null,
      source: data.source,
      relatedGuruId: data.relatedGuruId ?? null,
      sortOrder: data.sortOrder,
      status: data.status,
    },
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "timeline.create", resourceType: "timeline_entry", resourceId: entry.id,
    metadata: { key: entry.key }, ...meta,
  });
  return entry;
}

export async function updateTimelineEntry(ctx: AuthContext, id: string, input: unknown, meta = {}) {
  const existing = await prisma.timelineEntry.findUnique({ where: { id } });
  if (!existing) throw notFound("Timeline entry not found");
  const data = timelineInputSchema.partial().parse(input);
  const updated = await prisma.timelineEntry.update({
    where: { id },
    data: {
      key: data.key,
      dateLabel: data.dateLabel,
      title: data.title,
      description: data.description === undefined ? undefined : data.description,
      mediaUrl: data.mediaUrl === undefined ? undefined : data.mediaUrl,
      source: data.source,
      relatedGuruId: data.relatedGuruId === undefined ? undefined : data.relatedGuruId,
      sortOrder: data.sortOrder,
      status: data.status,
    },
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "timeline.update", resourceType: "timeline_entry", resourceId: id,
    metadata: { fields: Object.keys(data) }, ...meta,
  });
  return updated;
}

export async function deleteTimelineEntry(ctx: AuthContext, id: string, meta = {}) {
  const existing = await prisma.timelineEntry.findUnique({ where: { id } });
  if (!existing) throw notFound("Timeline entry not found");
  await prisma.timelineEntry.delete({ where: { id } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "timeline.delete", resourceType: "timeline_entry", resourceId: id,
    metadata: { key: existing.key }, ...meta,
  });
}
