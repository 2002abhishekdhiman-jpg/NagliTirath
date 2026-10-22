import "server-only";
import { adminItem, adminUpdate, adminDelete } from "@/lib/api/factory";
import { getGuruAdmin, updateGuru, deleteGuru } from "@/lib/services/guru.service";

/** GET /api/v1/admin/gurus/[id] — full guru record. */
export const GET = adminItem("gurus.read", getGuruAdmin);

/** PATCH /api/v1/admin/gurus/[id] — update a guru. */
export const PATCH = adminUpdate("gurus.update", updateGuru);

/** DELETE /api/v1/admin/gurus/[id] — soft delete. */
export const DELETE = adminDelete("gurus.delete", deleteGuru);
