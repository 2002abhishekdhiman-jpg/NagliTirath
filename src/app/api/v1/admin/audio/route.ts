import "server-only";
import { adminList, adminCreate, adminListQuerySchema } from "@/lib/api/factory";
import { listAudioAdmin, createAudioTrack } from "@/lib/services/media-content.service";

/** GET /api/v1/admin/audio — paginated admin list. */
export const GET = adminList("audio.read", adminListQuerySchema, listAudioAdmin);

/** POST /api/v1/admin/audio — create an audio track. */
export const POST = adminCreate("audio.create", createAudioTrack);
