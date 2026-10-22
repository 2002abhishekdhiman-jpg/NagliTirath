import "server-only";
import { adminItem, adminUpdate, adminDelete } from "@/lib/api/factory";
import { getUserAdmin, updateUser, deleteUser } from "@/lib/services/user.service";

/** GET /api/v1/admin/users/[id] — full user record with roles. */
export const GET = adminItem("users.manage", getUserAdmin);

/** PATCH /api/v1/admin/users/[id] — update user profile/roles/status. */
export const PATCH = adminUpdate("users.manage", updateUser);

/** DELETE /api/v1/admin/users/[id] — soft delete (last super admin protected). */
export const DELETE = adminDelete("users.manage", deleteUser);
