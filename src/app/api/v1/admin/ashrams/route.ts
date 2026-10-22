import "server-only";
import { adminList, adminCreate, adminListQuerySchema } from "@/lib/api/factory";
import { listAshramsAdmin, createAshram } from "@/lib/services/ashram.service";

/** GET /api/v1/admin/ashrams — paginated admin list. */
export const GET = adminList("ashrams.read", adminListQuerySchema, listAshramsAdmin);

/** POST /api/v1/admin/ashrams — create an ashram. */
export const POST = adminCreate("ashrams.create", createAshram);
