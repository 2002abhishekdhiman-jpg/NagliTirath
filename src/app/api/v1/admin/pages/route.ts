import "server-only";
import { adminList, adminCreate, adminListQuerySchema } from "@/lib/api/factory";
import { listPagesAdmin, createPage } from "@/lib/services/page.service";

/** GET /api/v1/admin/pages — paginated admin list. */
export const GET = adminList("pages.read", adminListQuerySchema, listPagesAdmin);

/** POST /api/v1/admin/pages — create a page. */
export const POST = adminCreate("pages.create", createPage);
