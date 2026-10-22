import "server-only";
import { adminList, adminCreate, adminListQuerySchema } from "@/lib/api/factory";
import { listAlbumsAdmin, createAlbum } from "@/lib/services/media-content.service";

/** GET /api/v1/admin/gallery — paginated album admin list. */
export const GET = adminList("gallery.read", adminListQuerySchema, listAlbumsAdmin);

/** POST /api/v1/admin/gallery — create a gallery album. */
export const POST = adminCreate("gallery.create", createAlbum);
