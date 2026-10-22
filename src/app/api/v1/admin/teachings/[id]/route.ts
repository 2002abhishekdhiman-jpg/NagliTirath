import "server-only";
import { adminItem, adminUpdate, adminDelete } from "@/lib/api/factory";
import {
  getTeachingAdmin,
  updateTeaching,
  deleteTeaching,
} from "@/lib/services/teaching.service";

/** GET /api/v1/admin/teachings/[id] — full teaching record. */
export const GET = adminItem("teachings.read", getTeachingAdmin);

/** PATCH /api/v1/admin/teachings/[id] — update a teaching. */
export const PATCH = adminUpdate("teachings.update", updateTeaching);

/** DELETE /api/v1/admin/teachings/[id] — soft delete. */
export const DELETE = adminDelete("teachings.delete", deleteTeaching);
