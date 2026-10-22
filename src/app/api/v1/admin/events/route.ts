import "server-only";
import { adminList, adminCreate, adminListQuerySchema } from "@/lib/api/factory";
import { listEventsAdmin, createEvent } from "@/lib/services/event.service";

/** GET /api/v1/admin/events — paginated admin list. */
export const GET = adminList("events.read", adminListQuerySchema, listEventsAdmin);

/** POST /api/v1/admin/events — create an event. */
export const POST = adminCreate("events.create", createEvent);
