import "server-only";
import { adminItem, adminUpdate, adminDelete } from "@/lib/api/factory";
import {
  getAudioAdmin,
  updateAudioTrack,
  deleteAudioTrack,
} from "@/lib/services/media-content.service";

/** GET /api/v1/admin/audio/[id] — full audio track record. */
export const GET = adminItem("audio.read", getAudioAdmin);

/** PATCH /api/v1/admin/audio/[id] — update an audio track. */
export const PATCH = adminUpdate("audio.update", updateAudioTrack);

/** DELETE /api/v1/admin/audio/[id] — delete an audio track. */
export const DELETE = adminDelete("audio.delete", deleteAudioTrack);
