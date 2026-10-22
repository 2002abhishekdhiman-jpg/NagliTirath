import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";

/**
 * Admin dashboard metrics — every number is computed from the database.
 * (Never hardcode dashboard statistics.)
 */
export const getDashboardMetrics = cache(async () => {
  const now = new Date();
  const deletedAt = null;

  const [
    pagesPublished,
    pagesDraft,
    articlesTotal,
    articlesDraft,
    gurusTotal,
    booksTotal,
    mediaItems,
    audioTotal,
    videoTotal,
    galleryAlbums,
    upcomingEvents,
    pastEvents,
    contactNew,
    draftsAwaitingReview,
    usersActive,
    recentAudit,
  ] = await Promise.all([
    prisma.page.count({ where: { status: "PUBLISHED", deletedAt } }),
    prisma.page.count({ where: { status: "DRAFT", deletedAt } }),
    prisma.article.count({ where: { deletedAt } }),
    prisma.article.count({ where: { status: "DRAFT", deletedAt } }),
    prisma.guru.count({ where: { deletedAt } }),
    prisma.book.count({ where: { deletedAt } }),
    prisma.mediaAsset.count({ where: { deletedAt } }),
    prisma.audioTrack.count({ where: { deletedAt } }),
    prisma.video.count({ where: { deletedAt } }),
    prisma.galleryAlbum.count({ where: { deletedAt } }),
    prisma.event.count({ where: { status: "PUBLISHED", deletedAt, endsAt: { gte: now } } }),
    prisma.event.count({ where: { status: "PUBLISHED", deletedAt, endsAt: { lt: now } } }),
    prisma.contactSubmission.count({ where: { status: "NEW" } }),
    prisma.$transaction([
      prisma.page.count({ where: { status: "DRAFT", deletedAt } }),
      prisma.article.count({ where: { status: "DRAFT", deletedAt } }),
      prisma.teaching.count({ where: { status: "DRAFT", deletedAt } }),
      prisma.book.count({ where: { status: "DRAFT", deletedAt } }),
    ]).then((parts) => parts.reduce((a, b) => a + b, 0)),
    prisma.user.count({ where: { status: "ACTIVE", deletedAt: null } }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        action: true,
        resourceType: true,
        resourceId: true,
        actorEmail: true,
        createdAt: true,
      },
    }),
  ]);

  const recentContent = await getRecentContentChanges();

  return {
    pagesPublished,
    pagesDraft,
    articlesTotal,
    articlesDraft,
    gurusTotal,
    booksTotal,
    mediaItems,
    audioTotal,
    videoTotal,
    galleryAlbums,
    upcomingEvents,
    pastEvents,
    contactNew,
    draftsAwaitingReview,
    usersActive,
    recentAudit,
    recentContent,
  };
});

async function getRecentContentChanges() {
  const [pages, articles, events, books] = await Promise.all([
    prisma.page.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 3, select: { id: true, title: true, slug: true, status: true, updatedAt: true } }),
    prisma.article.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 3, select: { id: true, title: true, slug: true, status: true, updatedAt: true } }),
    prisma.event.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 2, select: { id: true, title: true, slug: true, status: true, updatedAt: true } }),
    prisma.book.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 2, select: { id: true, title: true, slug: true, status: true, updatedAt: true } }),
  ]);
  const merged = [
    ...pages.map((p) => ({ ...p, kind: "Page" as const })),
    ...articles.map((a) => ({ ...a, kind: "Article" as const })),
    ...events.map((e) => ({ ...e, kind: "Event" as const })),
    ...books.map((b) => ({ ...b, kind: "Book" as const })),
  ];
  return merged.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()).slice(0, 8);
}
