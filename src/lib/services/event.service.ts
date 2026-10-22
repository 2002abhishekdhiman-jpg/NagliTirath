import "server-only";
import { cache } from "react";
import { cacheLife } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { notFound, conflict, badRequest } from "@/lib/errors";
import { sanitizeRichText } from "@/lib/sanitize";
import { recordAudit } from "@/lib/audit";
import { slugify } from "@/lib/utils";
import type { AuthContext } from "@/lib/auth/context";
import { escapeLike, offsetFor, pageMeta } from "@/lib/services/list";
import { seoInputSchema, eventStatusEnum, listQuerySchema } from "@/lib/schemas/query";

const eventSelect = {
  id: true, slug: true, title: true, shortDescription: true, description: true,
  startsAt: true, endsAt: true, timeZone: true, location: true, coverUrl: true,
  registrationUrl: true, status: true, cancelledNote: true, calendarExport: true,
  seoTitle: true, seoDescription: true, seoImage: true, updatedAt: true, createdAt: true,
} as const;

/**
 * Upcoming = ends in the future. Events auto-move to the past archive when
 * their configured end date passes — no manual intervention.
 */
export async function listUpcomingEvents(take = 6) {
  "use cache";
  // Time-filtered query: cached so the build does not bake `new Date()` into
  // the static shell (cacheComponents), while still refreshing every minute.
  cacheLife("minutes");
  const now = new Date();
  return prisma.event.findMany({
    where: { status: { in: ["PUBLISHED", "CANCELLED"] }, deletedAt: null, endsAt: { gte: now } },
    select: eventSelect,
    orderBy: { startsAt: "asc" },
    take,
  });
}

export async function listPastEvents(query: z.infer<typeof listQuerySchema>) {
  "use cache";
  cacheLife("minutes");
  const now = new Date();
  const where: Prisma.EventWhereInput = {
    status: { in: ["PUBLISHED", "CANCELLED"] },
    deletedAt: null,
    endsAt: { lt: now },
    ...(query.q ? { title: { contains: escapeLike(query.q) } } : {}),
  };
  const [total, items] = await Promise.all([
    prisma.event.count({ where }),
    prisma.event.findMany({
      where,
      select: eventSelect,
      orderBy: { startsAt: "desc" },
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) };
}

export const getPublishedEvent = cache(async (slug: string) => {
  "use cache";
  cacheLife("hours");
  return prisma.event.findFirst({
    where: { slug, status: { in: ["PUBLISHED", "CANCELLED"] }, deletedAt: null },
    select: eventSelect,
  });
});

/**
 * Whether an event's end time has passed. Cached so prerendering does not read
 * `Date.now()` into the static shell; re-evaluated every minute.
 */
export async function isEventPast(endsAt: Date): Promise<boolean> {
  "use cache";
  cacheLife("minutes");
  return endsAt.getTime() < Date.now();
}

// ─────────────────────── admin ───────────────────────

export async function listEventsAdmin(query: z.infer<typeof listQuerySchema> & { status?: string }) {
  const where = {
    deletedAt: null,
    ...(query.status && query.status !== "ALL" ? { status: query.status as never } : {}),
    ...(query.q ? { title: { contains: escapeLike(query.q) } } : {}),
  };
  const [total, items] = await Promise.all([
    prisma.event.count({ where }),
    prisma.event.findMany({
      where,
      select: eventSelect,
      orderBy: { startsAt: "desc" },
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) };
}

export async function getEventAdmin(id: string) {
  const event = await prisma.event.findFirst({ where: { OR: [{ id }, { slug: id }], deletedAt: null } });
  if (!event) throw notFound("Event not found");
  return event;
}

export const eventInputSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .max(160)
      .optional()
      .transform((v) => (v ? slugify(v) : undefined)),
    title: z.string().trim().min(1, "Title is required").max(300),
    shortDescription: z.string().trim().max(600).optional().nullable(),
    description: z.string().max(300_000).optional().nullable(),
    startsAt: z.coerce.date({ error: "Start date/time is required" }),
    endsAt: z.coerce.date({ error: "End date/time is required" }),
    timeZone: z.string().trim().max(60).default("Asia/Kolkata"),
    location: z.string().trim().max(400).optional().nullable(),
    coverUrl: z.string().trim().max(500).optional().nullable(),
    registrationUrl: z.string().trim().max(500).optional().nullable(),
    calendarExport: z.boolean().default(true),
    status: eventStatusEnum.default("DRAFT"),
    cancelledNote: z.string().trim().max(500).optional().nullable(),
    ...seoInputSchema.shape,
  })
  .superRefine((val, ctx) => {
    if (val.endsAt.getTime() < val.startsAt.getTime()) {
      ctx.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "End date must be on or after the start date",
      });
    }
    if (val.registrationUrl && !/^https?:\/\//i.test(val.registrationUrl)) {
      ctx.addIssue({
        code: "custom",
        path: ["registrationUrl"],
        message: "Registration link must be an http(s) URL",
      });
    }
    if (val.status === "CANCELLED" && !val.cancelledNote) {
      ctx.addIssue({
        code: "custom",
        path: ["cancelledNote"],
        message: "Cancelled events must explain the cancellation",
      });
    }
  });

export type EventInput = z.infer<typeof eventInputSchema>;

async function ensureSlugFree(slug: string, ignoreId?: string) {
  const existing = await prisma.event.findUnique({ where: { slug } });
  if (existing && existing.id !== ignoreId) throw conflict(`Slug "/${slug}" is already in use`);
}

export async function createEvent(ctx: AuthContext, input: unknown, meta = {}) {
  const data = eventInputSchema.parse(input);
  const slug = data.slug ?? slugify(data.title);
  if (!slug) throw badRequest("Could not derive a slug");
  await ensureSlugFree(slug);
  const event = await prisma.event.create({
    data: {
      slug,
      title: data.title,
      shortDescription: data.shortDescription ?? null,
      description: data.description ? sanitizeRichText(data.description) : null,
      startsAt: data.startsAt,
      endsAt: data.endsAt,
      timeZone: data.timeZone,
      location: data.location ?? null,
      coverUrl: data.coverUrl ?? null,
      registrationUrl: data.registrationUrl ?? null,
      calendarExport: data.calendarExport,
      status: data.status,
      cancelledNote: data.cancelledNote ?? null,
      seoTitle: data.seoTitle ?? null,
      seoDescription: data.seoDescription ?? null,
      seoImage: data.seoImage ?? null,
    },
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "event.create", resourceType: "event", resourceId: event.id,
    metadata: { slug: event.slug, startsAt: event.startsAt.toISOString() }, ...meta,
  });
  return event;
}

export async function updateEvent(ctx: AuthContext, id: string, input: unknown, meta = {}) {
  const existing = await getEventAdmin(id);
  const data = eventInputSchema.partial().parse(input);
  const slug = data.slug ?? existing.slug;
  await ensureSlugFree(slug, existing.id);
  const updated = await prisma.event.update({
    where: { id: existing.id },
    data: {
      slug,
      title: data.title,
      shortDescription: data.shortDescription === undefined ? undefined : data.shortDescription,
      description: data.description === undefined ? undefined : data.description ? sanitizeRichText(data.description) : null,
      startsAt: data.startsAt,
      endsAt: data.endsAt,
      timeZone: data.timeZone,
      location: data.location === undefined ? undefined : data.location,
      coverUrl: data.coverUrl === undefined ? undefined : data.coverUrl,
      registrationUrl: data.registrationUrl === undefined ? undefined : data.registrationUrl,
      calendarExport: data.calendarExport,
      status: data.status,
      cancelledNote: data.cancelledNote === undefined ? undefined : data.cancelledNote,
      seoTitle: data.seoTitle === undefined ? undefined : data.seoTitle,
      seoDescription: data.seoDescription === undefined ? undefined : data.seoDescription,
      seoImage: data.seoImage === undefined ? undefined : data.seoImage,
    },
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "event.update", resourceType: "event", resourceId: updated.id,
    metadata: { slug: updated.slug, fields: Object.keys(data) }, ...meta,
  });
  return updated;
}

export async function deleteEvent(ctx: AuthContext, id: string, meta = {}) {
  const existing = await getEventAdmin(id);
  await prisma.event.update({ where: { id: existing.id }, data: { deletedAt: new Date(), status: "DRAFT" } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "event.delete", resourceType: "event", resourceId: existing.id,
    metadata: { slug: existing.slug, soft: true }, ...meta,
  });
}

export async function restoreEvent(ctx: AuthContext, id: string, meta = {}) {
  const existing = await prisma.event.findFirst({ where: { id, deletedAt: { not: null } } });
  if (!existing) throw notFound("Deleted event not found");
  await prisma.event.update({ where: { id }, data: { deletedAt: null, status: "DRAFT" } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "event.restore", resourceType: "event", resourceId: id, ...meta,
  });
  return existing;
}

/** iCalendar export for a single event (calendar export feature). */
export function eventToIcs(event: {
  title: string;
  description: string | null;
  startsAt: Date;
  endsAt: Date;
  location: string | null;
  slug: string;
}): string {
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (s: string) => s.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Nangli Tirath//Events//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${event.slug}@nanglitirath`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(event.startsAt)}`,
    `DTEND:${fmt(event.endsAt)}`,
    `SUMMARY:${esc(event.title)}`,
    ...(event.location ? [`LOCATION:${esc(event.location)}`] : []),
    ...(event.description ? [`DESCRIPTION:${esc(event.description.slice(0, 800))}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n");
}
