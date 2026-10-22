import { publicItem } from "@/lib/api/factory";
import { getPublishedEvent } from "@/lib/services/event.service";

/** GET /api/v1/events/[slug] — published event by slug. */
export const GET = publicItem(getPublishedEvent);
