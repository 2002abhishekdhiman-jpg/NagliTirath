import "server-only";
import { cache } from "react";
import { cacheLife } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { notFound, badRequest } from "@/lib/errors";
import { recordAudit } from "@/lib/audit";
import type { AuthContext } from "@/lib/auth/context";

// ───────────────────────── settings ─────────────────────────

export const DEFAULT_HOME_SECTIONS = {
  announcement: true,
  intro: true,
  wisdom: true,
  gurus: true,
  timeline: true,
  ashrams: true,
  events: true,
  library: true,
  media: true,
  gallery: true,
  visit: true,
} as const;

/**
 * Current year for the footer. Cached so prerendering never bakes an unstable
 * `new Date()` read into the static shell (cacheComponents requirement).
 */
export const getCurrentYear = cache(async (): Promise<number> => {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
});

/** All public settings as a plain object (per-request cached). */
export const getPublicSettings = cache(async (): Promise<Record<string, unknown>> => {
  "use cache";
  cacheLife("hours");
  const rows = await prisma.siteSetting.findMany({ where: { isPublic: true } });
  const out: Record<string, unknown> = {};
  for (const row of rows) out[row.key] = row.value;
  return out;
});

export const getSetting = cache(async (key: string): Promise<unknown> => {
  "use cache";
  cacheLife("hours");
  const row = await prisma.siteSetting.findUnique({ where: { key } });
  return row?.value ?? null;
});

export async function getHomeSections(): Promise<Record<string, boolean>> {
  const raw = (await getSetting("home.sections")) as Record<string, unknown> | null;
  return { ...DEFAULT_HOME_SECTIONS, ...(raw ?? {}) };
}

export async function getVisitInfo(): Promise<{
  address: string;
  mapUrl: string;
  directions: string;
  timings: string;
  guidelines: string;
  note?: string;
}> {
  const raw = (await getSetting("visit.info")) as Record<string, unknown> | null;
  return {
    address: String(raw?.address ?? ""),
    mapUrl: String(raw?.mapUrl ?? ""),
    directions: String(raw?.directions ?? ""),
    timings: String(raw?.timings ?? ""),
    guidelines: String(raw?.guidelines ?? ""),
    note: raw?.note ? String(raw.note) : undefined,
  };
}

export async function getSeoDefaults(): Promise<{ titleSuffix: string; description: string }> {
  const raw = (await getSetting("seo.defaults")) as Record<string, unknown> | null;
  return {
    titleSuffix: String(raw?.titleSuffix ?? " | Nangli Tirath"),
    description: String(raw?.description ?? ""),
  };
}

export async function listAllSettings() {
  return prisma.siteSetting.findMany({ orderBy: [{ group: "asc" }, { key: "asc" }] });
}

const settingValueSchema = z.union([z.string(), z.number(), z.boolean(), z.array(z.unknown()), z.record(z.string(), z.unknown()), z.null()]);

export async function updateSetting(
  ctx: AuthContext,
  key: string,
  value: unknown,
  meta: { ip?: string | null; userAgent?: string | null } = {}
): Promise<void> {
  const parsed = settingValueSchema.parse(value);
  const existing = await prisma.siteSetting.findUnique({ where: { key } });
  if (!existing) {
    await prisma.siteSetting.create({
      data: { key, value: parsed as object, isPublic: true, updatedById: ctx.user.id },
    });
  } else {
    await prisma.siteSetting.update({
      where: { key },
      data: { value: parsed as object, updatedById: ctx.user.id },
    });
  }
  await recordAudit({
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "settings.update",
    resourceType: "site_setting",
    resourceId: key,
    metadata: { key },
    ...meta,
  });
}

export async function updateSettingsBulk(
  ctx: AuthContext,
  entries: Array<{ key: string; value: unknown }>,
  meta: { ip?: string | null; userAgent?: string | null } = {}
): Promise<void> {
  for (const entry of entries) {
    await updateSetting(ctx, entry.key, entry.value, meta);
  }
}

// ───────────────────────── navigation ─────────────────────────

export const getNavigation = cache(
  async (position: "HEADER" | "FOOTER", locale = "en") => {
    "use cache";
    cacheLife("hours");
    return prisma.navigationItem.findMany({
      where: { position, visible: true, locale },
      orderBy: { sortOrder: "asc" },
    });
  }
);

export async function listNavigationAdmin() {
  return prisma.navigationItem.findMany({ orderBy: [{ position: "asc" }, { sortOrder: "asc" }] });
}

const navInputSchema = z.object({
  label: z.string().trim().min(1).max(60),
  href: z.string().trim().min(1).max(300),
  position: z.enum(["HEADER", "FOOTER"]),
  parentLabel: z.string().trim().max(60).nullable().optional(),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  visible: z.boolean().default(true),
  locale: z.string().trim().max(10).default("en"),
});

export type NavInput = z.infer<typeof navInputSchema>;

export async function createNavigationItem(ctx: AuthContext, input: NavInput, meta = {}) {
  const data = navInputSchema.parse(input);
  const item = await prisma.navigationItem.create({ data });
  await recordAudit({
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "navigation.create",
    resourceType: "navigation_item",
    resourceId: item.id,
    metadata: { label: item.label },
    ...meta,
  });
  return item;
}

export async function updateNavigationItem(ctx: AuthContext, id: string, input: Partial<NavInput>, meta = {}) {
  const existing = await prisma.navigationItem.findUnique({ where: { id } });
  if (!existing) throw notFound("Navigation item not found");
  const data = navInputSchema.partial().parse(input);
  const item = await prisma.navigationItem.update({ where: { id }, data });
  await recordAudit({
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "navigation.update",
    resourceType: "navigation_item",
    resourceId: id,
    metadata: { changed: Object.keys(data) },
    ...meta,
  });
  return item;
}

export async function deleteNavigationItem(ctx: AuthContext, id: string, meta = {}) {
  const existing = await prisma.navigationItem.findUnique({ where: { id } });
  if (!existing) throw notFound("Navigation item not found");
  await prisma.navigationItem.delete({ where: { id } });
  await recordAudit({
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "navigation.delete",
    resourceType: "navigation_item",
    resourceId: id,
    metadata: { label: existing.label },
    ...meta,
  });
}

// ───────────────────────── announcements ─────────────────────────

export const getActiveAnnouncement = cache(async () => {
  "use cache";
  // Announcements are time-windowed, so refresh them every minute instead of
  // baking `new Date()` into the static shell (cacheComponents requirement).
  cacheLife("minutes");
  const now = new Date();
  return prisma.announcement.findFirst({
    where: {
      active: true,
      OR: [{ startsAt: null }, { startsAt: { lte: now } }],
      AND: [{ OR: [{ endsAt: null }, { endsAt: { gte: now } }] }],
    },
    orderBy: { sortOrder: "asc" },
  });
});

export async function listAnnouncementsAdmin() {
  return prisma.announcement.findMany({ orderBy: { sortOrder: "asc" } });
}

const announcementInputSchema = z.object({
  message: z.string().trim().min(1).max(500),
  linkHref: z.string().trim().max(300).nullable().optional(),
  linkLabel: z.string().trim().max(60).nullable().optional(),
  startsAt: z.coerce.date().nullable().optional(),
  endsAt: z.coerce.date().nullable().optional(),
  active: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});

export type AnnouncementInput = z.infer<typeof announcementInputSchema>;

export async function createAnnouncement(ctx: AuthContext, input: unknown, meta = {}) {
  const data = announcementInputSchema.parse(input);
  if (data.startsAt && data.endsAt && data.endsAt < data.startsAt) {
    throw badRequest("End date must be after start date");
  }
  const item = await prisma.announcement.create({ data: data as Prisma.AnnouncementUncheckedCreateInput });
  await recordAudit({
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "announcement.create",
    resourceType: "announcement",
    resourceId: item.id,
    ...meta,
  });
  return item;
}

export async function updateAnnouncement(ctx: AuthContext, id: string, input: unknown, meta = {}) {
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) throw notFound("Announcement not found");
  const data = announcementInputSchema.partial().parse(input);
  if (data.startsAt && data.endsAt && data.endsAt < data.startsAt) {
    throw badRequest("End date must be after start date");
  }
  const item = await prisma.announcement.update({ where: { id }, data: data as Prisma.AnnouncementUncheckedUpdateInput });
  await recordAudit({
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "announcement.update",
    resourceType: "announcement",
    resourceId: id,
    ...meta,
  });
  return item;
}

export async function deleteAnnouncement(ctx: AuthContext, id: string, meta = {}) {
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) throw notFound("Announcement not found");
  await prisma.announcement.delete({ where: { id } });
  await recordAudit({
    actorId: ctx.user.id,
    actorEmail: ctx.user.email,
    action: "announcement.delete",
    resourceType: "announcement",
    resourceId: id,
    ...meta,
  });
}
