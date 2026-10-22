import "server-only";
import { adminItem, adminUpdate, adminDelete } from "@/lib/api/factory";
import { getAshramAdmin, updateAshram, deleteAshram } from "@/lib/services/ashram.service";

/** GET /api/v1/admin/ashrams/[id] — full ashram record. */
export const GET = adminItem("ashrams.read", getAshramAdmin);

/** PATCH /api/v1/admin/ashrams/[id] — update an ashram. */
export const PATCH = adminUpdate("ashrams.update", updateAshram);

/** DELETE /api/v1/admin/ashrams/[id] — soft delete. */
export const DELETE = adminDelete("ashrams.delete", deleteAshram);
