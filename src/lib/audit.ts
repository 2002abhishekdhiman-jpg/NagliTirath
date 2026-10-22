import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";

export interface AuditEntry {
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  metadata?: Record<string, unknown>;
  ip?: string | null;
  userAgent?: string | null;
}

/**
 * Record an administrative action in the audit log.
 * Never throws: audit failures must not break the requested operation, but
 * they are logged loudly.
 */
export async function recordAudit(entry: AuditEntry): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: entry.actorId ?? null,
        actorEmail: entry.actorEmail ?? null,
        action: entry.action,
        resourceType: entry.resourceType,
        resourceId: entry.resourceId ?? null,
        metadata: (entry.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
        ip: entry.ip ?? null,
        userAgent: entry.userAgent?.slice(0, 300) ?? null,
      },
    });
  } catch (err) {
    logger.error({ err, action: entry.action, resourceType: entry.resourceType }, "audit log write failed");
  }
}

/** Paginated audit log listing for the admin UI (audit.read permission enforced by caller). */
export async function listAuditLogs(query: {
  page: number;
  pageSize: number;
  actor?: string;
  action?: string;
  resourceType?: string;
}) {
  const { offsetFor, pageMeta } = await import("@/lib/services/list");
  const where = {
    ...(query.actor ? { actorEmail: { contains: query.actor } } : {}),
    ...(query.action ? { action: { contains: query.action } } : {}),
    ...(query.resourceType ? { resourceType: query.resourceType } : {}),
  };
  const [total, items] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return { items, meta: pageMeta(total, query.page, query.pageSize) };
}
