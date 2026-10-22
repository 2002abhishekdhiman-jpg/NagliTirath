import "server-only";
import { z } from "zod";
import { withErrors, ok, okList } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { searchRecord, adminListQuerySchema } from "@/lib/api/factory";
import { listAuditLogs } from "@/lib/audit";

const querySchema = adminListQuerySchema.extend({
  actor: z.string().trim().max(200).optional(),
  action: z.string().trim().max(120).optional(),
  resourceType: z.string().trim().max(80).optional(),
});

/** GET /api/v1/admin/audit-logs — paginated audit trail with filters. */
export const GET = withErrors(async (request: Request) => {
  await requirePermission("audit.read");
  const query = querySchema.parse(searchRecord(request));
  const { items, meta } = await listAuditLogs(query);
  return okList(items, meta);
});
