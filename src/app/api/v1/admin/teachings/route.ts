import "server-only";
import { adminList, adminCreate, adminListQuerySchema } from "@/lib/api/factory";
import { listTeachingsAdmin, createTeaching } from "@/lib/services/teaching.service";

/** GET /api/v1/admin/teachings — paginated admin list. */
export const GET = adminList("teachings.read", adminListQuerySchema, listTeachingsAdmin);

/** POST /api/v1/admin/teachings — create a teaching. */
export const POST = adminCreate("teachings.create", createTeaching);
