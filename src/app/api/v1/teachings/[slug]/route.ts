import { publicItem } from "@/lib/api/factory";
import { getPublishedTeaching } from "@/lib/services/teaching.service";

/** GET /api/v1/teachings/[slug] — published teaching by slug. */
export const GET = publicItem(getPublishedTeaching);
