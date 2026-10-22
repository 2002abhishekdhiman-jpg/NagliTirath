import { z } from "zod";
import { publicList } from "@/lib/api/factory";
import { listPublishedTeachings } from "@/lib/services/teaching.service";

/** GET /api/v1/teachings — published teachings (paginated, filterable). */
export const GET = publicList(
  z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(12),
    q: z.string().trim().max(200).optional(),
    guru: z.string().trim().max(120).optional(),
    language: z.string().trim().max(30).optional(),
  }),
  listPublishedTeachings
);
