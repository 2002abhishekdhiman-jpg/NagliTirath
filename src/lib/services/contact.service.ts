import "server-only";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { notFound, badRequest } from "@/lib/errors";
import { sanitizeMultiline, sanitizeText } from "@/lib/sanitize";
import { recordAudit } from "@/lib/audit";
import type { AuthContext } from "@/lib/auth/context";
import { escapeLike, offsetFor, pageMeta } from "@/lib/services/list";
import { listQuerySchema } from "@/lib/schemas/query";
import { contactInputSchema } from "@/lib/schemas/contact";

/**
 * Contact form intake.
 *
 * Spam protection layers applied by the route handler before calling this:
 * honeypot field, rate limiting and same-origin check.
 * Validation schema is shared with the client form (@/lib/schemas/contact).
 */

export { contactInputSchema };
export type { ContactInput } from "@/lib/schemas/contact";

export async function submitContact(
  input: unknown,
  meta: { ip?: string | null; userAgent?: string | null } = {}
) {
  const data = contactInputSchema.parse(input);
  if (data.website) {
    // Bot filled the honeypot — accept silently and discard.
    throw badRequest("Invalid submission");
  }
  const submission = await prisma.contactSubmission.create({
    data: {
      name: sanitizeText(data.name, 120),
      email: sanitizeText(data.email, 200),
      subject: sanitizeText(data.subject, 200),
      message: sanitizeMultiline(data.message, 5000),
      consent: true,
      ip: meta.ip ?? null,
      userAgent: meta.userAgent?.slice(0, 300) ?? null,
    },
  });
  return submission;
}

// ─────────────────────── admin ───────────────────────

export async function listContactSubmissions(
  query: z.infer<typeof listQuerySchema> & { status?: string }
) {
  const where = {
    ...(query.status && query.status !== "ALL" ? { status: query.status as never } : {}),
    ...(query.q
      ? {
          OR: [
            { name: { contains: escapeLike(query.q) } },
            { email: { contains: escapeLike(query.q) } },
            { subject: { contains: escapeLike(query.q) } },
          ],
        }
      : {}),
  };
  const [total, items] = await Promise.all([
    prisma.contactSubmission.count({ where }),
    prisma.contactSubmission.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) };
}

export async function getContactSubmission(id: string) {
  const row = await prisma.contactSubmission.findUnique({ where: { id } });
  if (!row) throw notFound("Submission not found");
  return row;
}

export async function setContactStatus(
  ctx: AuthContext,
  id: string,
  status: "NEW" | "READ" | "REPLIED" | "SPAM",
  meta = {}
) {
  const existing = await getContactSubmission(id);
  const row = await prisma.contactSubmission.update({ where: { id: existing.id }, data: { status } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "contact.status", resourceType: "contact_submission", resourceId: id,
    metadata: { status }, ...meta,
  });
  return row;
}

export async function deleteContactSubmission(ctx: AuthContext, id: string, meta = {}) {
  const existing = await getContactSubmission(id);
  await prisma.contactSubmission.delete({ where: { id: existing.id } });
  await recordAudit({
    actorId: ctx.user.id, actorEmail: ctx.user.email,
    action: "contact.delete", resourceType: "contact_submission", resourceId: id,
    metadata: { subject: existing.subject }, ...meta,
  });
}
