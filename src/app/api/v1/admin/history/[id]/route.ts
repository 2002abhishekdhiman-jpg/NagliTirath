import "server-only";
import { withErrors, ok, notFound } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { adminUpdate, adminDelete } from "@/lib/api/factory";
import {
  updateTimelineEntry,
  deleteTimelineEntry,
} from "@/lib/services/timeline.service";

import { prisma } from "@/lib/prisma";

async function getEntry(id: string) {
  const entry = await prisma.timelineEntry.findFirst({
    where: { OR: [{ id }, { key: id }] },
  });
  if (!entry) throw notFound("Timeline entry not found");
  return entry;
}

/** GET /api/v1/admin/history/[id] — a single timeline entry. */
export const GET = withErrors(async (_request: Request, ctx: { params: Promise<{ id: string }> }) => {
  await requirePermission("history.read");
  const id = decodeURIComponent((await ctx.params).id);
  return ok(await getEntry(id));
});

/** PATCH /api/v1/admin/history/[id] — update a timeline entry. */
export const PATCH = adminUpdate("history.update", (ctx, id, input, meta) =>
  updateTimelineEntry(ctx, id, input, meta)
);

/** DELETE /api/v1/admin/history/[id] — delete a timeline entry. */
export const DELETE = adminDelete("history.delete", deleteTimelineEntry);
