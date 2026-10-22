import "server-only";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { notFound } from "@/lib/errors";
import { sanitizeRichText, sanitizeText } from "@/lib/sanitize";
import { recordAudit } from "@/lib/audit";
import type { AuthContext } from "@/lib/auth/context";

/**
 * Database-backed translations.
 *
 * A translated page exists only when a Translation row exists — the UI must
 * never pretend a page is translated when no verified translation is present.
 * `entityType` covers: page | article | teaching | guru | ashram | book |
 * announcement | navigation.
 */

export const TRANSLATABLE_ENTITIES = [
  "page",
  "article",
  "teaching",
  "guru",
  "ashram",
  "book",
  "announcement",
  "navigation",
] as const;

export const SUPPORTED_LOCALES = ["en", "hi"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export function isLocale(value: string): value is Locale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export interface TranslationRow {
  title: string | null;
  summary: string | null;
  body: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
}

export async function getTranslation(
  entityType: string,
  entityId: string,
  locale: string
): Promise<TranslationRow | null> {
  const row = await prisma.translation.findUnique({
    where: { entityType_entityId_locale: { entityType, entityId, locale } },
  });
  if (!row) return null;
  return {
    title: row.title,
    summary: row.summary,
    body: row.body,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
  };
}

/** Fetch a translation by looking up the base entity's slug first. */
export async function getTranslationBySlug(
  entityType: string,
  slug: string,
  locale: string
): Promise<TranslationRow | null> {
  const id = await resolveEntityId(entityType, slug);
  if (!id) return null;
  return getTranslation(entityType, id, locale);
}

async function resolveEntityId(entityType: string, slug: string): Promise<string | null> {
  const modelMap: Record<string, string> = {
    page: "page",
    article: "article",
    teaching: "teaching",
    guru: "guru",
    ashram: "ashram",
    book: "book",
  };
  const modelName = modelMap[entityType];
  if (!modelName) return null;
  const models = prisma as unknown as Record<
    string,
    { findUnique: (args: { where: { slug: string } }) => Promise<{ id: string } | null> }
  >;
  const row = await models[modelName]?.findUnique({ where: { slug } });
  return row?.id ?? null;
}

export const translationInputSchema = z.object({
  entityType: z.enum(TRANSLATABLE_ENTITIES),
  entityId: z.string().trim().min(1),
  locale: z.enum(SUPPORTED_LOCALES).refine((l) => l !== DEFAULT_LOCALE, {
    message: "Default locale content is edited on the entity itself",
  }),
  title: z.string().trim().max(300).nullable().optional(),
  summary: z.string().trim().max(1000).nullable().optional(),
  body: z.string().max(400_000).nullable().optional(),
  seoTitle: z.string().trim().max(70).nullable().optional(),
  seoDescription: z.string().trim().max(170).nullable().optional(),
});

export type TranslationInput = z.infer<typeof translationInputSchema>;

/** Admin listing of all translation rows (paginated, filterable). */
export async function listTranslationsAdmin(query: {
  page: number;
  pageSize: number;
  q?: string;
  entityType?: string;
  locale?: string;
}) {
  const { offsetFor, pageMeta } = await import("@/lib/services/list");
  const { escapeLike } = await import("@/lib/services/list");
  const where = {
    ...(query.entityType && query.entityType !== "ALL"
      ? { entityType: query.entityType }
      : {}),
    ...(query.locale && query.locale !== "ALL" ? { locale: query.locale } : {}),
    ...(query.q ? { title: { contains: escapeLike(query.q) } } : {}),
  };
  const [total, items] = await Promise.all([
    prisma.translation.count({ where }),
    prisma.translation.findMany({
      where,
      orderBy: [{ entityType: "asc" }, { entityId: "asc" }, { locale: "asc" }],
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) };
}

export async function upsertTranslation(ctx: AuthContext, input: unknown, meta = {}) {
  const data = translationInputSchema.parse(input);
  const payload = {
    title: data.title ? sanitizeText(data.title, 300) : null,
    summary: data.summary ? sanitizeText(data.summary, 1000) : null,
    body: data.body !== null && data.body !== undefined ? sanitizeRichText(data.body) : null,
    seoTitle: data.seoTitle ?? null,
    seoDescription: data.seoDescription ?? null,
  };
  const key = {
    entityType_entityId_locale: {
      entityType: data.entityType,
      entityId: data.entityId,
      locale: data.locale,
    },
  };
  const existing = await prisma.translation.findUnique({ where: key });
  const row = await prisma.translation.upsert({
    where: key,
    update: payload,
    create: {
      entityType: data.entityType,
      entityId: data.entityId,
      locale: data.locale,
      ...payload,
    },
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: existing ? "translation.update" : "translation.create",
    resourceType: "translation", resourceId: row.id,
    metadata: { entityType: data.entityType, entityId: data.entityId, locale: data.locale },
    ...meta,
  });
  return row;
}

export async function deleteTranslation(ctx: AuthContext, id: string, meta = {}) {
  const existing = await prisma.translation.findUnique({ where: { id } });
  if (!existing) throw notFound("Translation not found");
  await prisma.translation.delete({ where: { id } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "translation.delete", resourceType: "translation", resourceId: id,
    metadata: { entityType: existing.entityType, locale: existing.locale }, ...meta,
  });
}

export async function listTranslationsFor(entityType: string, entityId: string) {
  return prisma.translation.findMany({
    where: { entityType, entityId },
    orderBy: { locale: "asc" },
  });
}
