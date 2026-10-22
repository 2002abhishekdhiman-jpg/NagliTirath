import "server-only";
import { adminList, adminCreate, adminListQuerySchema } from "@/lib/api/factory";
import { listGurusAdmin, createGuru } from "@/lib/services/guru.service";

/** GET /api/v1/admin/gurus — paginated admin list. */
export const GET = adminList("gurus.read", adminListQuerySchema, listGurusAdmin);

/** POST /api/v1/admin/gurus — create a guru profile. */
export const POST = adminCreate("gurus.create", createGuru);
