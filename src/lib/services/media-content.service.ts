import "server-only";
import { cache } from "react";
import { cacheLife } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { notFound, conflict, badRequest } from "@/lib/errors";
import { sanitizeText } from "@/lib/sanitize";
import { recordAudit } from "@/lib/audit";
import { slugify } from "@/lib/utils";
import type { AuthContext } from "@/lib/auth/context";
import { escapeLike, offsetFor, pageMeta } from "@/lib/services/list";
import { statusEnum, listQuerySchema } from "@/lib/schemas/query";

// ═══════════════════════ AUDIO ═══════════════════════

const audioInclude = {
  mediaAsset: { select: { key: true, mimeType: true, sizeBytes: true, durationSeconds: true } },
} as const;

export const listPublishedAudio = cache(
  async (query: { page: number; pageSize: number; q?: string; category?: string }) => {
    "use cache";
    cacheLife("hours");
    const where = {
      status: "PUBLISHED" as const,
      deletedAt: null,
      ...(query.category ? { category: query.category } : {}),
      ...(query.q ? { title: { contains: escapeLike(query.q) } } : {}),
    };
    const [total, items] = await Promise.all([
      prisma.audioTrack.count({ where }),
      prisma.audioTrack.findMany({
        where,
        include: audioInclude,
        orderBy: [{ trackNumber: "asc" }, { publishedAt: "desc" }],
        skip: offsetFor(query.page, query.pageSize),
        take: query.pageSize,
      }),
    ]);
    return { items, meta: pageMeta(total, query.page, query.pageSize) };
  }
);

export const listFeaturedAudio = cache(async (take = 5) => {
  "use cache";
  cacheLife("hours");
  return prisma.audioTrack.findMany({
    where: { status: "PUBLISHED", deletedAt: null },
    include: audioInclude,
    orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
    take,
  });
});

export async function listAudioAdmin(query: z.infer<typeof listQuerySchema> & { status?: string }) {
  const where = {
    deletedAt: null,
    ...(query.status && query.status !== "ALL" ? { status: query.status as never } : {}),
    ...(query.q ? { title: { contains: escapeLike(query.q) } } : {}),
  };
  const [total, items] = await Promise.all([
    prisma.audioTrack.count({ where }),
    prisma.audioTrack.findMany({
      where,
      include: audioInclude,
      orderBy: { createdAt: "desc" },
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) };
}

/** Full audio track record for the admin editor (id or slug). */
export async function getAudioAdmin(id: string) {
  const track = await prisma.audioTrack.findFirst({
    where: { OR: [{ id }, { slug: id }], deletedAt: null },
    include: {
      mediaAsset: { select: { id: true, key: true, filename: true, mimeType: true, sizeBytes: true } },
      thumbAsset: { select: { id: true, key: true } },
    },
  });
  if (!track) throw notFound("Audio track not found");
  return track;
}

/** Full video record for the admin editor (id or slug). */
export async function getVideoAdmin(id: string) {
  const video = await prisma.video.findFirst({
    where: { OR: [{ id }, { slug: id }], deletedAt: null },
    include: { mediaAsset: { select: { id: true, key: true, filename: true } } },
  });
  if (!video) throw notFound("Video not found");
  return video;
}

export const audioInputSchema = z.object({
  slug: z.string().trim().max(160).optional().transform((v) => (v ? slugify(v) : undefined)),
  title: z.string().trim().min(1, "Title is required").max(300),
  description: z.string().trim().max(1000).optional().nullable(),
  category: z.string().trim().max(80).optional().nullable(),
  mediaAssetId: z.string().trim().min(1, "Upload an audio file first"),
  thumbnailMediaId: z.string().trim().max(60).nullable().optional(),
  durationSeconds: z.number().int().min(0).max(86_400).nullable().optional(),
  trackNumber: z.number().int().min(0).max(9999).nullable().optional(),
  isFeatured: z.boolean().default(false),
  status: statusEnum.default("DRAFT"),
});

export async function createAudioTrack(ctx: AuthContext, input: unknown, meta = {}) {
  const data = audioInputSchema.parse(input);
  const asset = await prisma.mediaAsset.findUnique({ where: { id: data.mediaAssetId } });
  if (!asset || asset.deletedAt || asset.kind !== "AUDIO") throw badRequest("Referenced audio file not found");
  const slug = data.slug ?? slugify(data.title);
  if (!slug) throw badRequest("Could not derive a slug");
  if (await prisma.audioTrack.findUnique({ where: { slug } })) throw conflict(`Slug "/${slug}" already exists`);
  const track = await prisma.audioTrack.create({
    data: {
      slug,
      title: data.title,
      description: data.description ?? null,
      category: data.category ?? null,
      mediaAssetId: asset.id,
      thumbnailMediaId: data.thumbnailMediaId ?? null,
      durationSeconds: data.durationSeconds ?? asset.durationSeconds,
      trackNumber: data.trackNumber ?? null,
      isFeatured: data.isFeatured,
      status: data.status,
      publishedAt: data.status === "PUBLISHED" ? new Date() : null,
    },
    include: audioInclude,
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "audio.create", resourceType: "audio_track", resourceId: track.id,
    metadata: { slug: track.slug }, ...meta,
  });
  return track;
}

export async function updateAudioTrack(ctx: AuthContext, id: string, input: unknown, meta = {}) {
  const existing = await prisma.audioTrack.findFirst({ where: { OR: [{ id }, { slug: id }], deletedAt: null } });
  if (!existing) throw notFound("Audio track not found");
  const data = audioInputSchema.partial().parse(input);
  if (data.mediaAssetId) {
    const asset = await prisma.mediaAsset.findUnique({ where: { id: data.mediaAssetId } });
    if (!asset || asset.deletedAt || asset.kind !== "AUDIO") throw badRequest("Referenced audio file not found");
  }
  const statusChanged = data.status !== undefined && data.status !== existing.status;
  const track = await prisma.audioTrack.update({
    where: { id: existing.id },
    data: {
      slug: data.slug,
      title: data.title,
      description: data.description === undefined ? undefined : data.description,
      category: data.category === undefined ? undefined : data.category,
      mediaAssetId: data.mediaAssetId,
      thumbnailMediaId: data.thumbnailMediaId === undefined ? undefined : data.thumbnailMediaId,
      durationSeconds: data.durationSeconds === undefined ? undefined : data.durationSeconds,
      trackNumber: data.trackNumber === undefined ? undefined : data.trackNumber,
      isFeatured: data.isFeatured,
      status: data.status,
      publishedAt: statusChanged && data.status === "PUBLISHED" && !existing.publishedAt ? new Date() : undefined,
    },
    include: audioInclude,
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "audio.update", resourceType: "audio_track", resourceId: track.id,
    metadata: { slug: track.slug, fields: Object.keys(data) }, ...meta,
  });
  return track;
}

export async function deleteAudioTrack(ctx: AuthContext, id: string, meta = {}) {
  const existing = await prisma.audioTrack.findFirst({ where: { OR: [{ id }, { slug: id }], deletedAt: null } });
  if (!existing) throw notFound("Audio track not found");
  await prisma.audioTrack.update({ where: { id: existing.id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "audio.delete", resourceType: "audio_track", resourceId: existing.id, ...meta,
  });
}

// ═══════════════════════ VIDEO ═══════════════════════

const videoInclude = {
  mediaAsset: { select: { key: true, mimeType: true, sizeBytes: true } },
} as const;

const videoWherePublished = { status: "PUBLISHED" as const, deletedAt: null };

export const listPublishedVideos = cache(
  async (query: { page: number; pageSize: number; q?: string; category?: string }) => {
    "use cache";
    cacheLife("hours");
    const where = {
      ...videoWherePublished,
      ...(query.category ? { category: query.category } : {}),
      ...(query.q ? { title: { contains: escapeLike(query.q) } } : {}),
    };
    const [total, items] = await Promise.all([
      prisma.video.count({ where }),
      prisma.video.findMany({
        where,
        include: videoInclude,
        orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
        skip: offsetFor(query.page, query.pageSize),
        take: query.pageSize,
      }),
    ]);
    return { items, meta: pageMeta(total, query.page, query.pageSize) };
  }
);

export const listFeaturedVideos = cache(async (take = 4) => {
  "use cache";
  cacheLife("hours");
  return prisma.video.findMany({
    where: videoWherePublished,
    include: videoInclude,
    orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
    take,
  });
});

export async function listVideosAdmin(query: z.infer<typeof listQuerySchema> & { status?: string }) {
  const where = {
    deletedAt: null,
    ...(query.status && query.status !== "ALL" ? { status: query.status as never } : {}),
    ...(query.q ? { title: { contains: escapeLike(query.q) } } : {}),
  };
  const [total, items] = await Promise.all([
    prisma.video.count({ where }),
    prisma.video.findMany({
      where,
      include: videoInclude,
      orderBy: { createdAt: "desc" },
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) };
}

export const videoInputSchema = z
  .object({
    slug: z.string().trim().max(160).optional().transform((v) => (v ? slugify(v) : undefined)),
    title: z.string().trim().min(1, "Title is required").max(300),
    description: z.string().trim().max(2000).optional().nullable(),
    category: z.string().trim().max(80).optional().nullable(),
    provider: z.enum(["YOUTUBE", "VIMEO", "UPLOAD", "EXTERNAL"]).default("YOUTUBE"),
    url: z.string().trim().max(500).nullable().optional(),
    mediaAssetId: z.string().trim().max(60).nullable().optional(),
    thumbnailUrl: z.string().trim().max(500).nullable().optional(),
    durationSeconds: z.number().int().min(0).max(86_400).nullable().optional(),
    isFeatured: z.boolean().default(false),
    status: statusEnum.default("DRAFT"),
  })
  .superRefine((val, ctx) => {
    if (val.provider === "UPLOAD" && !val.mediaAssetId) {
      ctx.addIssue({ code: "custom", path: ["mediaAssetId"], message: "Upload a video file first" });
    }
    if (val.provider !== "UPLOAD" && !val.url) {
      ctx.addIssue({ code: "custom", path: ["url"], message: "External video URL is required" });
    }
    if (val.url && !/^https?:\/\//i.test(val.url)) {
      ctx.addIssue({ code: "custom", path: ["url"], message: "URL must start with http(s)://" });
    }
  });

export type VideoInput = z.infer<typeof videoInputSchema>;

export async function createVideo(ctx: AuthContext, input: unknown, meta = {}) {
  const data = videoInputSchema.parse(input);
  const slug = data.slug ?? slugify(data.title);
  if (!slug) throw badRequest("Could not derive a slug");
  if (await prisma.video.findUnique({ where: { slug } })) throw conflict(`Slug "/${slug}" already exists`);
  if (data.mediaAssetId) {
    const asset = await prisma.mediaAsset.findUnique({ where: { id: data.mediaAssetId } });
    if (!asset || asset.deletedAt || asset.kind !== "VIDEO") throw badRequest("Referenced video file not found");
  }
  const video = await prisma.video.create({
    data: {
      slug,
      title: data.title,
      description: data.description ?? null,
      category: data.category ?? null,
      provider: data.provider,
      url: data.url ?? null,
      mediaAssetId: data.mediaAssetId ?? null,
      thumbnailUrl: data.thumbnailUrl ?? null,
      durationSeconds: data.durationSeconds ?? null,
      isFeatured: data.isFeatured,
      status: data.status,
      publishedAt: data.status === "PUBLISHED" ? new Date() : null,
    },
    include: videoInclude,
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "video.create", resourceType: "video", resourceId: video.id,
    metadata: { slug: video.slug }, ...meta,
  });
  return video;
}

export async function updateVideo(ctx: AuthContext, id: string, input: unknown, meta = {}) {
  const existing = await prisma.video.findFirst({ where: { OR: [{ id }, { slug: id }], deletedAt: null } });
  if (!existing) throw notFound("Video not found");
  const data = videoInputSchema.partial().parse(input);
  const statusChanged = data.status !== undefined && data.status !== existing.status;
  const video = await prisma.video.update({
    where: { id: existing.id },
    data: {
      slug: data.slug,
      title: data.title,
      description: data.description === undefined ? undefined : data.description,
      category: data.category === undefined ? undefined : data.category,
      provider: data.provider,
      url: data.url === undefined ? undefined : data.url,
      mediaAssetId: data.mediaAssetId === undefined ? undefined : data.mediaAssetId,
      thumbnailUrl: data.thumbnailUrl === undefined ? undefined : data.thumbnailUrl,
      durationSeconds: data.durationSeconds === undefined ? undefined : data.durationSeconds,
      isFeatured: data.isFeatured,
      status: data.status,
      publishedAt: statusChanged && data.status === "PUBLISHED" && !existing.publishedAt ? new Date() : undefined,
    },
    include: videoInclude,
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "video.update", resourceType: "video", resourceId: video.id,
    metadata: { slug: video.slug, fields: Object.keys(data) }, ...meta,
  });
  return video;
}

export async function deleteVideo(ctx: AuthContext, id: string, meta = {}) {
  const existing = await prisma.video.findFirst({ where: { OR: [{ id }, { slug: id }], deletedAt: null } });
  if (!existing) throw notFound("Video not found");
  await prisma.video.update({ where: { id: existing.id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "video.delete", resourceType: "video", resourceId: existing.id, ...meta,
  });
}

/** Extract a YouTube video id for thumbnail/embed use. */
export function youtubeId(url: string): string | null {
  const m = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,20})/i
  );
  return m?.[1] ?? null;
}

// ═══════════════════════ GALLERY ═══════════════════════

const albumInclude = {
  coverMedia: { select: { key: true, alt: true, caption: true } },
  images: {
    orderBy: { sortOrder: "asc" as const },
    select: {
      id: true,
      caption: true,
      alt: true,
      sortOrder: true,
      mediaAsset: { select: { key: true, mimeType: true, width: true, height: true, alt: true, caption: true } },
    },
    take: 4,
  },
  _count: { select: { images: true } },
} as const;

export const listPublishedAlbums = cache(async (opts: { featuredOnly?: boolean; take?: number } = {}) => {
  "use cache";
  cacheLife("hours");
  return prisma.galleryAlbum.findMany({
    where: { status: "PUBLISHED", deletedAt: null, ...(opts.featuredOnly ? { isFeatured: true } : {}) },
    include: albumInclude,
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
    ...(opts.take ? { take: opts.take } : {}),
  });
});

export const getPublishedAlbum = cache(async (slug: string) => {
  "use cache";
  cacheLife("hours");
  const album = await prisma.galleryAlbum.findFirst({
    where: { slug, status: "PUBLISHED", deletedAt: null },
  });
  if (!album) return null;
  const full = await prisma.galleryAlbum.findUnique({
    where: { id: album.id },
    include: {
      coverMedia: { select: { key: true, alt: true, caption: true } },
      images: {
        orderBy: { sortOrder: "asc" },
        include: { mediaAsset: { select: { key: true, alt: true, caption: true, width: true, height: true, mimeType: true } } },
      },
    },
  });
  return full;
});

export async function listAlbumsAdmin(query: z.infer<typeof listQuerySchema> & { status?: string }) {
  const where = {
    deletedAt: null,
    ...(query.status && query.status !== "ALL" ? { status: query.status as never } : {}),
    ...(query.q ? { title: { contains: escapeLike(query.q) } } : {}),
  };
  const [total, items] = await Promise.all([
    prisma.galleryAlbum.count({ where }),
    prisma.galleryAlbum.findMany({
      where,
      include: { _count: { select: { images: true } }, coverMedia: { select: { key: true } } },
      orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) };
}

export async function getAlbumAdmin(id: string) {
  const album = await prisma.galleryAlbum.findFirst({
    where: { OR: [{ id }, { slug: id }], deletedAt: null },
    include: {
      images: {
        orderBy: { sortOrder: "asc" },
        include: { mediaAsset: { select: { key: true, filename: true, mimeType: true } } },
      },
    },
  });
  if (!album) throw notFound("Album not found");
  return album;
}

export const albumInputSchema = z.object({
  slug: z.string().trim().max(160).optional().transform((v) => (v ? slugify(v) : undefined)),
  title: z.string().trim().min(1, "Title is required").max(300),
  description: z.string().trim().max(2000).optional().nullable(),
  coverMediaId: z.string().trim().max(60).nullable().optional(),
  isFeatured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  status: statusEnum.default("DRAFT"),
});

export async function createAlbum(ctx: AuthContext, input: unknown, meta = {}) {
  const data = albumInputSchema.parse(input);
  const slug = data.slug ?? slugify(data.title);
  if (!slug) throw badRequest("Could not derive a slug");
  if (await prisma.galleryAlbum.findUnique({ where: { slug } })) throw conflict(`Slug "/${slug}" already exists`);
  const album = await prisma.galleryAlbum.create({
    data: {
      slug,
      title: data.title,
      description: data.description ?? null,
      coverMediaId: data.coverMediaId ?? null,
      isFeatured: data.isFeatured,
      sortOrder: data.sortOrder,
      status: data.status,
      publishedAt: data.status === "PUBLISHED" ? new Date() : null,
    },
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "gallery.create", resourceType: "gallery_album", resourceId: album.id,
    metadata: { slug: album.slug }, ...meta,
  });
  return album;
}

export async function updateAlbum(ctx: AuthContext, id: string, input: unknown, meta = {}) {
  const existing = await getAlbumAdmin(id);
  const data = albumInputSchema.partial().parse(input);
  const statusChanged = data.status !== undefined && data.status !== existing.status;
  const album = await prisma.galleryAlbum.update({
    where: { id: existing.id },
    data: {
      slug: data.slug,
      title: data.title,
      description: data.description === undefined ? undefined : data.description,
      coverMediaId: data.coverMediaId === undefined ? undefined : data.coverMediaId,
      isFeatured: data.isFeatured,
      sortOrder: data.sortOrder,
      status: data.status,
      publishedAt: statusChanged && data.status === "PUBLISHED" && !existing.publishedAt ? new Date() : undefined,
    },
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "gallery.update", resourceType: "gallery_album", resourceId: album.id,
    metadata: { slug: album.slug, fields: Object.keys(data) }, ...meta,
  });
  return album;
}

export async function deleteAlbum(ctx: AuthContext, id: string, meta = {}) {
  const existing = await getAlbumAdmin(id);
  await prisma.galleryAlbum.update({ where: { id: existing.id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "gallery.delete", resourceType: "gallery_album", resourceId: existing.id,
    metadata: { slug: existing.slug, soft: true }, ...meta,
  });
}

export const galleryImageInputSchema = z.object({
  mediaAssetId: z.string().trim().min(1, "Choose an image"),
  caption: z.string().trim().max(300).nullable().optional(),
  alt: z.string().trim().max(200).default(""),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});

export async function addImageToAlbum(ctx: AuthContext, albumId: string, input: unknown, meta = {}) {
  const album = await getAlbumAdmin(albumId);
  const data = galleryImageInputSchema.parse(input);
  const asset = await prisma.mediaAsset.findUnique({ where: { id: data.mediaAssetId } });
  if (!asset || asset.deletedAt || asset.kind !== "IMAGE") throw badRequest("Referenced image not found");
  const row = await prisma.galleryImage.create({
    data: {
      albumId: album.id,
      mediaAssetId: asset.id,
      caption: data.caption ?? null,
      alt: data.alt || sanitizeText(asset.alt ?? asset.filename, 200),
      sortOrder: data.sortOrder,
    },
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "gallery.image_add", resourceType: "gallery_image", resourceId: row.id,
    metadata: { album: album.slug }, ...meta,
  });
  return row;
}

export async function updateGalleryImage(
  ctx: AuthContext,
  imageId: string,
  input: { caption?: string | null; alt?: string; sortOrder?: number },
  meta = {}
) {
  const existing = await prisma.galleryImage.findUnique({ where: { id: imageId } });
  if (!existing) throw notFound("Gallery image not found");
  const row = await prisma.galleryImage.update({
    where: { id: imageId },
    data: {
      caption: input.caption === undefined ? undefined : input.caption,
      alt: input.alt,
      sortOrder: input.sortOrder,
    },
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "gallery.image_update", resourceType: "gallery_image", resourceId: imageId, ...meta,
  });
  return row;
}

export async function removeImageFromAlbum(ctx: AuthContext, imageId: string, meta = {}) {
  const existing = await prisma.galleryImage.findUnique({ where: { id: imageId } });
  if (!existing) throw notFound("Gallery image not found");
  await prisma.galleryImage.delete({ where: { id: imageId } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "gallery.image_remove", resourceType: "gallery_image", resourceId: imageId,    ...meta,
  });
}
