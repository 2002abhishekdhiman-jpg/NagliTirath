import { z } from "zod";
import { publicList } from "@/lib/api/factory";
import { listPublishedVideos } from "@/lib/services/media-content.service";

/** GET /api/v1/video — published videos and discourses. */
export const GET = publicList(
  z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(12),
    q: z.string().trim().max(200).optional(),
    category: z.string().trim().max(80).optional(),
  }),
  listPublishedVideos
);
