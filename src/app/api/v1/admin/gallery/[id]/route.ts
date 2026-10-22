import "server-only";
import { adminItem, adminUpdate, adminDelete } from "@/lib/api/factory";
import { getAlbumAdmin, updateAlbum, deleteAlbum } from "@/lib/services/media-content.service";

/** GET /api/v1/admin/gallery/[id] — full album record with its images. */
export const GET = adminItem("gallery.read", getAlbumAdmin);

/** PATCH /api/v1/admin/gallery/[id] — update an album. */
export const PATCH = adminUpdate("gallery.update", updateAlbum);

/** DELETE /api/v1/admin/gallery/[id] — delete an album (cascades images). */
export const DELETE = adminDelete("gallery.delete", deleteAlbum);
