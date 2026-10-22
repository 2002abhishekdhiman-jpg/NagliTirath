import { publicItem } from "@/lib/api/factory";
import { getPublishedAshram } from "@/lib/services/ashram.service";

/** GET /api/v1/ashrams/[slug] — published ashram by slug. */
export const GET = publicItem(getPublishedAshram);
