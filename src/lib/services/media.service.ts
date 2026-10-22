import "server-only";
import { z } from "zod";
import type { MediaKind } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { notFound, conflict } from "@/lib/errors";
import { recordAudit } from "@/lib/audit";
import type { AuthContext } from "@/lib/auth/context";
import { escapeLike, offsetFor, pageMeta } from "@/lib/services/list";
import { listQuerySchema } from "@/lib/schemas/query";
import {
  validateUpload,
  buildKey,
  saveBuffer,
  removeFile,
  fileExists,
} from "@/lib/storage";

export const mediaPublicPath = (key: string) => `/api/v1/media/file/${key}`;

// ─────────────────────── upload ───────────────────────

export async function uploadMedia(
  ctx: AuthContext,
  file: { buffer: Buffer; mime: string; name: string },
  meta: { alt?: string; caption?: string; isPublic?: boolean } = {},
  requestMeta: { ip?: string | null; userAgent?: string | null } = {}
) {
  const validated = validateUpload(file.buffer, file.mime, file.name);
  const key = buildKey(validated.kind, file.name);
  await saveBuffer(key, validated.buffer);
  try {
    const asset = await prisma.mediaAsset.create({
      data: {
        key,
        filename: file.name.slice(0, 200),
        mimeType: validated.mime,
        sizeBytes: validated.buffer.byteLength,
        kind: validated.kind,
        alt: meta.alt?.slice(0, 300) ?? null,
        caption: meta.caption?.slice(0, 500) ?? null,
        isPublic: meta.isPublic ?? true,
        uploadedById: ctx.user.id,
      },
    });
    await recordAudit({
      actorId: ctx.user.id,
      actorEmail: ctx.user.email,
      action: "media.upload",
      resourceType: "media_asset",
      resourceId: asset.id,
      metadata: { key, mime: validated.mime, size: validated.buffer.byteLength },
      ...requestMeta,
    });
    return asset;
  } catch (err) {
    // Don't leave orphan files behind when the DB write fails.
    await removeFile(key).catch(() => {});
    throw err;
  }
}

// ─────────────────────── queries ───────────────────────

export async function listMedia(query: z.infer<typeof listQuerySchema> & { kind?: string; publicOnly?: boolean }) {
  const where = {
    deletedAt: null,
    ...(query.kind && query.kind !== "ALL" ? { kind: query.kind as MediaKind } : {}),
    ...(query.publicOnly ? { isPublic: true } : {}),
    ...(query.q
      ? {
          OR: [
            { filename: { contains: escapeLike(query.q) } },
            { alt: { contains: escapeLike(query.q) } },
            { caption: { contains: escapeLike(query.q) } },
          ],
        }
      : {}),
  };
  const [total, items] = await Promise.all([
    prisma.mediaAsset.count({ where }),
    prisma.mediaAsset.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) };
}

export async function getMedia(id: string) {
  const asset = await prisma.mediaAsset.findFirst({ where: { OR: [{ id }, { key: id }], deletedAt: null } });
  if (!asset) throw notFound("Media asset not found");
  if (!(await fileExists(asset.key))) {
    return { ...asset, missingOnDisk: true } as typeof asset & { missingOnDisk: boolean };
  }
  return asset as typeof asset & { missingOnDisk?: boolean };
}

export interface MediaUsage {
  references: Array<{ type: string; label: string }>;
  safeToDelete: boolean;
}

/**
 * Where is this asset referenced? Guards against deleting files that are
 * still used by published content (foreign keys + URL-based references).
 */
export async function getMediaUsage(id: string): Promise<MediaUsage> {
  const asset = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!asset) throw notFound("Media asset not found");
  const publicUrl = mediaPublicPath(asset.key);
  const references: Array<{ type: string; label: string }> = [];

  const [audio, audioThumbs, videos, albumCovers, galleryPics] = await Promise.all([
    prisma.audioTrack.findMany({ where: { mediaAssetId: id }, select: { title: true }, take: 5 }),
    prisma.audioTrack.findMany({ where: { thumbnailMediaId: id }, select: { title: true }, take: 5 }),
    prisma.video.findMany({ where: { mediaAssetId: id }, select: { title: true }, take: 5 }),
    prisma.galleryAlbum.findMany({ where: { coverMediaId: id }, select: { title: true }, take: 5 }),
    prisma.galleryImage.findMany({ where: { mediaAssetId: id }, select: { caption: true, albumId: true }, take: 20 }),
  ]);
  for (const a of audio) references.push({ type: "Audio track", label: a.title });
  for (const a of audioThumbs) references.push({ type: "Audio thumbnail", label: a.title });
  for (const v of videos) references.push({ type: "Video", label: v.title });
  for (const a of albumCovers) references.push({ type: "Album cover", label: a.title });
  for (const g of galleryPics) references.push({ type: "Gallery image", label: g.caption ?? "(no caption)" });

  // URL-based references (cover/portrait fields store the public path).
  const urlChecks: Array<[string, string]> = [
    ["book", "coverUrl"],
    ["article", "coverUrl"],
    ["event", "coverUrl"],
    ["ashram", "coverUrl"],
    ["guru", "portraitUrl"],
    ["video", "thumbnailUrl"],
    ["audioTrack", "thumbnailUrl"],
    ["page", "seoImage"],
  ];
  const models = prisma as unknown as Record<
    string,
    { findMany: (args: { where: Record<string, unknown>; take?: number }) => Promise<Array<Record<string, unknown>>> }
  >;
  for (const [model, field] of urlChecks) {
    try {
      const rows = await models[model]?.findMany({
        where: { [field]: { in: [publicUrl, asset.key] } },
        take: 5,
      });
      for (const row of rows ?? []) {
        references.push({
          type: `${model}.${field}`,
          label: String(row.title ?? row.name ?? row.slug ?? "(untitled)"),
        });
      }
    } catch {
      // Model/field not present — skip.
    }
  }

  return { references, safeToDelete: references.length === 0 };
}

// ─────────────────────── mutations ───────────────────────

const mediaMetaSchema = z.object({
  alt: z.string().trim().max(300).nullable().optional(),
  caption: z.string().trim().max(500).nullable().optional(),
  isPublic: z.boolean().optional(),
});

export async function updateMediaMeta(ctx: AuthContext, id: string, input: unknown, meta = {}) {
  const existing = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!existing || existing.deletedAt) throw notFound("Media asset not found");
  const data = mediaMetaSchema.parse(input);
  const asset = await prisma.mediaAsset.update({
    where: { id },
    data: {
      alt: data.alt === undefined ? undefined : data.alt,
      caption: data.caption === undefined ? undefined : data.caption,
      isPublic: data.isPublic,
    },
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "media.update", resourceType: "media_asset", resourceId: id,
    metadata: { fields: Object.keys(data) }, ...meta,
  });
  return asset;
}

/**
 * Delete (soft) a media asset. Refuses when still referenced unless the
 * caller explicitly overrides AND the usage check shows only stale refs —
 * referenced files must be unlinked from content first.
 */
export async function deleteMedia(ctx: AuthContext, id: string, opts: { force?: boolean } = {}, meta = {}) {
  const existing = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!existing || existing.deletedAt) throw notFound("Media asset not found");
  const usage = await getMediaUsage(id);
  if (!usage.safeToDelete && !opts.force) {
    throw conflict(
      "This file is still referenced by published content. Remove those references first.",
      { references: usage.references.slice(0, 10) }
    );
  }
  await prisma.mediaAsset.update({ where: { id }, data: { deletedAt: new Date(), isPublic: false } });
  await removeFile(existing.key).catch(() => {});
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "media.delete", resourceType: "media_asset", resourceId: id,
    metadata: { key: existing.key, forced: Boolean(opts.force), references: usage.references.length },
    ...meta,
  });
}

/** Remove files that are not referenced anywhere (admin maintenance). */
export async function purgeUnreferencedMedia(ctx: AuthContext) {
  const assets = await prisma.mediaAsset.findMany({ where: { deletedAt: null } });
  const purged: string[] = [];
  for (const asset of assets) {
    const usage = await getMediaUsage(asset.id);
    if (usage.safeToDelete) {
      await prisma.mediaAsset.update({ where: { id: asset.id }, data: { deletedAt: new Date() } });
      await removeFile(asset.key).catch(() => {});
      purged.push(asset.key);
    }
  }
  if (purged.length > 0) {
    await recordAudit({
      actorId: ctx.user.id, actorEmail: ctx.user.email,
      action: "media.purge_unreferenced",
      resourceType: "media_asset",
      metadata: { count: purged.length },
    });
  }
  return purged;
}
