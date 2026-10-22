import { z } from "zod";
import { publicList } from "@/lib/api/factory";
import { listPublishedAlbums } from "@/lib/services/media-content.service";

/** GET /api/v1/gallery — published photo albums. */
export const GET = publicList(
  z.object({
    featured: z.enum(["true", "false"]).optional(),
    take: z.coerce.number().int().min(1).max(50).optional(),
  }),
  (q) =>
    listPublishedAlbums({
      featuredOnly: q.featured === "true",
      take: q.take,
    })
);
