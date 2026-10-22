import "server-only";
import { connection } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { searchQuerySchema } from "@/lib/schemas/query";
import { escapeLike, offsetFor, pageMeta } from "@/lib/services/list";
import { excerpt } from "@/lib/utils";

/**
 * Global search across published content using indexed MySQL LIKE queries.
 * (Introduce a dedicated search engine only when scale/relevance justifies it.)
 */

export type SearchType =
  | "pages"
  | "articles"
  | "gurus"
  | "ashrams"
  | "teachings"
  | "books"
  | "events"
  | "audio"
  | "video";

export interface SearchResultItem {
  type: SearchType;
  title: string;
  excerpt: string;
  href: string;
}

const TYPE_CONFIG: Array<{
  type: SearchType;
  label: string;
  run: (term: string, take: number) => PromiseLike<Array<{ slug: string } & Record<string, unknown>>>;
}> = [
  {
    type: "pages",
    label: "Pages",
    run: (term, take) =>
      prisma.page.findMany({
        where: {
          status: "PUBLISHED",
          deletedAt: null,
          OR: [
            { title: { contains: escapeLike(term) } },
            { body: { contains: escapeLike(term) } },
          ],
        },
        select: { slug: true, title: true, body: true },
        orderBy: { updatedAt: "desc" },
        take,
      }),
  },
  {
    type: "articles",
    label: "Articles",
    run: (term, take) =>
      prisma.article.findMany({
        where: {
          status: "PUBLISHED",
          deletedAt: null,
          OR: [
            { title: { contains: escapeLike(term) } },
            { excerpt: { contains: escapeLike(term) } },
            { body: { contains: escapeLike(term) } },
          ],
        },
        select: { slug: true, title: true, excerpt: true },
        orderBy: { publishedAt: "desc" },
        take,
      }),
  },
  {
    type: "gurus",
    label: "Gurus",
    run: (term, take) =>
      prisma.guru.findMany({
        where: {
          status: "PUBLISHED",
          deletedAt: null,
          OR: [
            { name: { contains: escapeLike(term) } },
            { shortBio: { contains: escapeLike(term) } },
            { biography: { contains: escapeLike(term) } },
          ],
        },
        select: { slug: true, name: true, shortBio: true },
        take,
      }),
  },
  {
    type: "ashrams",
    label: "Ashrams",
    run: (term, take) =>
      prisma.ashram.findMany({
        where: {
          status: "PUBLISHED",
          deletedAt: null,
          OR: [
            { name: { contains: escapeLike(term) } },
            { location: { contains: escapeLike(term) } },
            { description: { contains: escapeLike(term) } },
          ],
        },
        select: { slug: true, name: true, location: true },
        take,
      }),
  },
  {
    type: "teachings",
    label: "Teachings",
    run: (term, take) =>
      prisma.teaching.findMany({
        where: {
          status: "PUBLISHED",
          deletedAt: null,
          OR: [
            { title: { contains: escapeLike(term) } },
            { summary: { contains: escapeLike(term) } },
            { body: { contains: escapeLike(term) } },
          ],
        },
        select: { slug: true, title: true, summary: true },
        orderBy: { publishedAt: "desc" },
        take,
      }),
  },
  {
    type: "books",
    label: "Library",
    run: (term, take) =>
      prisma.book.findMany({
        where: {
          status: "PUBLISHED",
          deletedAt: null,
          OR: [
            { title: { contains: escapeLike(term) } },
            { authorAttributed: { contains: escapeLike(term) } },
            { description: { contains: escapeLike(term) } },
          ],
        },
        select: { slug: true, title: true, authorAttributed: true, description: true },
        take,
      }),
  },
  {
    type: "events",
    label: "Events",
    run: (term, take) =>
      prisma.event.findMany({
        where: {
          status: { in: ["PUBLISHED", "CANCELLED"] },
          deletedAt: null,
          OR: [
            { title: { contains: escapeLike(term) } },
            { shortDescription: { contains: escapeLike(term) } },
          ],
        },
        select: { slug: true, title: true, shortDescription: true },
        orderBy: { startsAt: "desc" },
        take,
      }),
  },
  {
    type: "audio",
    label: "Audio",
    run: (term, take) =>
      prisma.audioTrack.findMany({
        where: { status: "PUBLISHED", deletedAt: null, title: { contains: escapeLike(term) } },
        select: { slug: true, title: true, description: true },
        take,
      }),
  },
  {
    type: "video",
    label: "Video",
    run: (term, take) =>
      prisma.video.findMany({
        where: { status: "PUBLISHED", deletedAt: null, title: { contains: escapeLike(term) } },
        select: { slug: true, title: true, description: true },
        take,
      }),
  },
];

const HREF_PREFIX: Record<SearchType, string> = {
  pages: "",
  articles: "/articles",
  gurus: "/gurus",
  ashrams: "/ashrams",
  teachings: "/teachings",
  books: "/library/books",
  events: "/events",
  audio: "/media/audio",
  video: "/media/video",
};

function toResult(type: SearchType, row: { slug: string } & Record<string, unknown>): SearchResultItem {
  const title = String(row.title ?? row.name ?? row.slug);
  const text = String(row.excerpt ?? row.summary ?? row.description ?? row.shortBio ?? row.shortDescription ?? row.body ?? row.authorAttributed ?? row.location ?? "");
  return {
    type,
    title,
    excerpt: excerpt(text || title, 180),
    href: `${HREF_PREFIX[type]}/${row.slug}`,
  };
}

export interface SearchOutcome {
  results: SearchResultItem[];
  counts: Record<string, number>;
  meta: { total: number; page: number; pageSize: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
  took: number;
}

export async function globalSearch(rawQuery: z.infer<typeof searchQuerySchema>): Promise<SearchOutcome> {
  // Search is inherently request-bound (timing + live DB): defer past the
  // prerender phase so query internals never run during static-shell
  // generation (blocking-prerender-current-time). No-ops at request time,
  // including inside route handlers.
  await connection();
  // Timing telemetry only — `performance.now()` is exempt from Next.js
  // prerender current-time validation (blocking-prerender-current-time).
  const started = performance.now();
  const query = searchQuerySchema.parse(rawQuery);
  const term = query.q.trim();
  const perTypeLimit = Math.min(30, query.pageSize * 3);

  const activeTypes =
    query.type === "all" ? TYPE_CONFIG : TYPE_CONFIG.filter((c) => c.type === query.type);

  const counts: Record<string, number> = {};
  const all: SearchResultItem[] = [];
  for (const config of activeTypes) {
    try {
      const rows = await config.run(term, perTypeLimit);
      counts[config.type] = rows.length;
      for (const row of rows) all.push(toResult(config.type, row));
    } catch {
      counts[config.type] = 0;
    }
  }

  // Rank: title-contains first, then alphabetical.
  const lower = term.toLowerCase();
  all.sort((a, b) => {
    const aTitle = a.title.toLowerCase().includes(lower) ? 0 : 1;
    const bTitle = b.title.toLowerCase().includes(lower) ? 0 : 1;
    if (aTitle !== bTitle) return aTitle - bTitle;
    return a.title.localeCompare(b.title);
  });

  const start = offsetFor(query.page, query.pageSize);
  const results = all.slice(start, start + query.pageSize);
  return {
    results,
    counts,
    meta: pageMeta(all.length, query.page, query.pageSize),
    took: Math.round(performance.now() - started),
  };
}

/** Lightweight suggestion source for the navbar search (top matches only). */
export async function searchSuggestions(term: string, limit = 6): Promise<SearchResultItem[]> {
  const t = term.trim();
  if (t.length < 2) return [];
  const out = await globalSearch({
    q: t,
    type: "all",
    page: 1,
    pageSize: limit,
  });
  return out.results.slice(0, limit);
}
