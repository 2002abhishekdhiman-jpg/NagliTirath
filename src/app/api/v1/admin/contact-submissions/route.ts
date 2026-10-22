import "server-only";
import { withErrors, ok, okList } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { searchRecord, adminListQuerySchema } from "@/lib/api/factory";
import { listContactSubmissions } from "@/lib/services/contact.service";

/** GET /api/v1/admin/contact-submissions — contact inbox (paginated). */
export const GET = withErrors(async (request: Request) => {
  await requirePermission("contact.manage");
  const query = adminListQuerySchema.parse(searchRecord(request));
  const { items, meta } = await listContactSubmissions(query);
  return okList(items, meta);
});
