import "server-only";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { notFound } from "@/lib/errors";
import { recordAudit } from "@/lib/audit";
import type { AuthContext } from "@/lib/auth/context";

/**
 * Legacy URL redirects.
 *
 * Preserves SEO from the original nanglitirath.com site: old paths are stored
 * here (seeded from the content audit) and enforced at the edge by
 * middleware.ts before rendering.
 */

export async function lookupRedirect(fromPath: string): Promise<{ toPath: string; statusCode: number } | null> {
  const normalized = fromPath.startsWith("/") ? fromPath : `/${fromPath}`;
  const row = await prisma.redirect.findUnique({ where: { fromPath: normalized } });
  if (!row) return null;
  // Fire-and-forget hit counter.
  void prisma.redirect
    .update({ where: { id: row.id }, data: { hitCount: { increment: 1 } } })
    .catch(() => {});
  return { toPath: row.toPath, statusCode: row.statusCode };
}

export async function listRedirects(q?: string) {
  return prisma.redirect.findMany({
    where: q
      ? {
          OR: [
            { fromPath: { contains: q.replace(/[\\%_]/g, "\\$&") } },
            { toPath: { contains: q.replace(/[\\%_]/g, "\\$&") } },
          ],
        }
      : {},
    orderBy: { createdAt: "desc" },
    take: 500,
  });
}

export const redirectInputSchema = z
  .object({
    fromPath: z.string().trim().min(1).max(300),
    toPath: z.string().trim().min(1).max(300),
    statusCode: z.coerce.number().int().refine((n) => [301, 302, 307, 308].includes(n), {
      message: "Status must be 301, 302, 307 or 308",
    }),
  })
  .superRefine((val, ctx) => {
    const norm = (p: string) => (p.startsWith("/") ? p : `/${p}`);
    if (norm(val.fromPath) === norm(val.toPath)) {
      ctx.addIssue({ code: "custom", path: ["toPath"], message: "Source and destination must differ" });
    }
    if (!norm(val.fromPath).startsWith("/")) {
      ctx.addIssue({ code: "custom", path: ["fromPath"], message: "Source must be a site path like /old-page" });
    }
    if (!norm(val.toPath).startsWith("/") && !/^https:\/\//.test(val.toPath)) {
      ctx.addIssue({ code: "custom", path: ["toPath"], message: "Destination must be a site path or https URL" });
    }
  });

export type RedirectInput = z.infer<typeof redirectInputSchema>;

export async function upsertRedirect(ctx: AuthContext, input: unknown, meta = {}) {
  const data = redirectInputSchema.parse(input);
  const fromPath = data.fromPath.startsWith("/") ? data.fromPath : `/${data.fromPath}`;
  const existing = await prisma.redirect.findUnique({ where: { fromPath } });
  if (existing && existing.toPath !== data.toPath) {
    // Re-pointing is allowed; keep it audited.
    const row = await prisma.redirect.update({
      where: { fromPath },
      data: { toPath: data.toPath, statusCode: data.statusCode },
    });
    await recordAudit({
      actorId: ctx.user.id, actorEmail: ctx.user.email,
      action: "redirect.update", resourceType: "redirect", resourceId: row.id,
      metadata: { fromPath, toPath: data.toPath }, ...meta,
    });
    return row;
  }
  if (existing) return existing;
  const row = await prisma.redirect.create({
    data: { fromPath, toPath: data.toPath, statusCode: data.statusCode },
  });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "redirect.create", resourceType: "redirect", resourceId: row.id,
    metadata: { fromPath, toPath: data.toPath }, ...meta,
  });
  return row;
}

export async function deleteRedirect(ctx: AuthContext, id: string, meta = {}) {
  const existing = await prisma.redirect.findUnique({ where: { id } });
  if (!existing) throw notFound("Redirect not found");
  await prisma.redirect.delete({ where: { id } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "redirect.delete", resourceType: "redirect", resourceId: id,
    metadata: { fromPath: existing.fromPath }, ...meta,
  });
}
