import { publicItem } from "@/lib/api/factory";
import { getPublishedGuru } from "@/lib/services/guru.service";

/** GET /api/v1/gurus/[slug] — published guru biography by slug. */
export const GET = publicItem(getPublishedGuru);
