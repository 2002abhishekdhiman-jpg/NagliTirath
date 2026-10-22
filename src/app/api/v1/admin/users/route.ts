import "server-only";
import { adminList, adminCreate, adminListQuerySchema } from "@/lib/api/factory";
import { listUsers, createUser } from "@/lib/services/user.service";

/** GET /api/v1/admin/users — paginated user list. */
export const GET = adminList("users.manage", adminListQuerySchema, listUsers);

/** POST /api/v1/admin/users — create a user. */
export const POST = adminCreate("users.manage", createUser);
