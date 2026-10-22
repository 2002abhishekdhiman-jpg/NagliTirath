import "server-only";
import { adminStaticList, adminCreate, adminListQuerySchema } from "@/lib/api/factory";
import { listTimelineAdmin, createTimelineEntry } from "@/lib/services/timeline.service";

/** GET /api/v1/admin/history — timeline entries (ordered, unpaginated). */
export const GET = adminStaticList("history.read", adminListQuerySchema, () => listTimelineAdmin());

/** POST /api/v1/admin/history — create a timeline entry. */
export const POST = adminCreate("history.create", createTimelineEntry);
