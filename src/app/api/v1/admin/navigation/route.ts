import "server-only";
import { z } from "zod";
import { withErrors, ok, okList, parseOrThrow } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { searchRecord } from "@/lib/api/factory";
import { listQuerySchema } from "@/lib/schemas/query";
import { prisma } from "@/lib/prisma";
import { offsetFor, pageMeta } from "@/lib/services/list";
import {
  createNavigationItem,
  type NavInput,
} from "@/lib/services/site.service";

const listSchema = listQuerySchema.extend({
  position: z.enum(["HEADER", "FOOTER", "ALL"]).default("ALL"),
});

/** GET /api/v1/admin/navigation — paginated navigation items. */
export const GET = withErrors(async (request: Request) => {
  await requirePermission("navigation.read");
  const query = listSchema.parse(searchRecord(request));
  const where = {
    ...(query.position !== "ALL" ? { position: query.position } : {}),
    ...(query.q ? { label: { contains: query.q } } : {}),
  };
  const [total, items] = await Promise.all([
    prisma.navigationItem.count({ where }),
    prisma.navigationItem.findMany({
      where,
      orderBy: [{ position: "asc" }, { sortOrder: "asc" }],
      skip: offsetFor(query.page, query.pageSize),
      take: query.pageSize,
    }),
  ]);
  return okList(items, pageMeta(total, query.page, query.pageSize));
});

/** POST /api/v1/admin/navigation — create a navigation item. */
export const POST = withErrors(async (request: Request) => {
  const ctx = await requirePermission("navigation.create");
  await assertCsrf(request);
  const input = parseOrThrow(z.custom<NavInput>(), await request.json().catch(() => null));
  const meta = await getRequestMeta();
  const item = await createNavigationItem(ctx, input, meta);
  return ok(item, { status: 201 });
});
