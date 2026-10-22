import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { absoluteUrl } from "@/lib/utils";

/**
 * XML sitemap generated from published database content.
 * Draft/unpublished/deleted content is excluded automatically.
 *
 * `cacheComponents` replaces the `revalidate` segment config, so the sitemap
 * is cached explicitly and refreshed hourly (the previous `revalidate`).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  cacheTag("sitemap");

  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/about",
    "/history",
    "/gurus",
    "/ashrams",
    "/teachings",
    "/events",
    "/library",
    "/articles",
    "/media",
    "/media/audio",
    "/media/video",
    "/gallery",
    "/visit",
    "/contact",
    "/sitemap",
    "/privacy-policy",
    "/terms",
  ].map((path) => ({
    url: absoluteUrl(path),
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.7,
  }));

  try {
    const [pages, articles, gurus, ashrams, teachings, books, events, albums] =
      await Promise.all([
        prisma.page.findMany({
          where: { status: "PUBLISHED", deletedAt: null, showInSitemap: true },
          select: { slug: true, updatedAt: true },
        }),
        prisma.article.findMany({
          where: { status: "PUBLISHED", deletedAt: null },
          select: { slug: true, updatedAt: true },
        }),
        prisma.guru.findMany({
          where: { status: "PUBLISHED", deletedAt: null },
          select: { slug: true, updatedAt: true },
        }),
        prisma.ashram.findMany({
          where: { status: "PUBLISHED", deletedAt: null },
          select: { slug: true, updatedAt: true },
        }),
        prisma.teaching.findMany({
          where: { status: "PUBLISHED", deletedAt: null },
          select: { slug: true, updatedAt: true },
        }),
        prisma.book.findMany({
          where: { status: "PUBLISHED", deletedAt: null },
          select: { slug: true, updatedAt: true },
        }),
        prisma.event.findMany({
          where: { status: { in: ["PUBLISHED", "CANCELLED"] }, deletedAt: null },
          select: { slug: true, updatedAt: true },
        }),
        prisma.galleryAlbum.findMany({
          where: { status: "PUBLISHED", deletedAt: null },
          select: { slug: true, updatedAt: true },
        }),
      ]);

    const toEntries = (rows: Array<{ slug: string; updatedAt: Date }>, prefix: string, priority: number) =>
      rows.map((row) => ({
        url: absoluteUrl(prefix ? `${prefix}/${row.slug}` : `/${row.slug}`),
        lastModified: row.updatedAt,
        changeFrequency: "monthly" as const,
        priority,
      }));

    return [
      ...staticRoutes,
      ...toEntries(pages, "", 0.6),
      ...toEntries(articles, "/articles", 0.6),
      ...toEntries(gurus, "/gurus", 0.7),
      ...toEntries(ashrams, "/ashrams", 0.6),
      ...toEntries(teachings, "/teachings", 0.6),
      ...toEntries(books, "/library/books", 0.6),
      ...toEntries(events, "/events", 0.8),
      ...toEntries(albums, "/gallery", 0.5),
    ];
  } catch {
    // Database unavailable at build time: serve static routes only.
    return staticRoutes;
  }
}
