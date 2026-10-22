import "server-only";
import { adminRestore } from "@/lib/api/factory";
import { restoreEvent } from "@/lib/services/event.service";

/** POST /api/v1/admin/events/[id]/restore — restore a soft-deleted event. */
export const POST = adminRestore("events.update", restoreEvent);
