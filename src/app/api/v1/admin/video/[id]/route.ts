import "server-only";
import { adminItem, adminUpdate, adminDelete } from "@/lib/api/factory";
import { getVideoAdmin, updateVideo, deleteVideo } from "@/lib/services/media-content.service";

/** GET /api/v1/admin/video/[id] — full video record. */
export const GET = adminItem("video.read", getVideoAdmin);

/** PATCH /api/v1/admin/video/[id] — update a video. */
export const PATCH = adminUpdate("video.update", updateVideo);

/** DELETE /api/v1/admin/video/[id] — delete a video. */
export const DELETE = adminDelete("video.delete", deleteVideo);
