import "server-only";
import { adminItem, adminUpdate, adminDelete } from "@/lib/api/factory";
import { getPageAdmin, updatePage, deletePage } from "@/lib/services/page.service";

/** GET /api/v1/admin/pages/[id] — full page record (id or slug). */
export const GET = adminItem("pages.read", getPageAdmin);

/** PATCH /api/v1/admin/pages/[id] — update a page. */
export const PATCH = adminUpdate("pages.update", updatePage);

/** DELETE /api/v1/admin/pages/[id] — soft delete. */
export const DELETE = adminDelete("pages.delete", deletePage);
