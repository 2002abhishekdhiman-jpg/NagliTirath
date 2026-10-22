import "server-only";
import { adminList, adminCreate, adminListQuerySchema } from "@/lib/api/factory";
import { listVideosAdmin, createVideo } from "@/lib/services/media-content.service";

/** GET /api/v1/admin/video — paginated admin list. */
export const GET = adminList("video.read", adminListQuerySchema, listVideosAdmin);

/** POST /api/v1/admin/video — create a video. */
export const POST = adminCreate("video.create", createVideo);
