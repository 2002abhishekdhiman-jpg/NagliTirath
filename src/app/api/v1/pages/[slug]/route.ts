import { publicItem } from "@/lib/api/factory";
import { getPublishedPage } from "@/lib/services/page.service";

/** GET /api/v1/pages/[slug] — published page by slug. */
export const GET = publicItem(getPublishedPage);
