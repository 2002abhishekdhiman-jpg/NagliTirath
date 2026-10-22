import "server-only";
import { adminItem, adminUpdate, adminDelete } from "@/lib/api/factory";
import { getEventAdmin, updateEvent, deleteEvent } from "@/lib/services/event.service";

/** GET /api/v1/admin/events/[id] — full event record. */
export const GET = adminItem("events.read", getEventAdmin);

/** PATCH /api/v1/admin/events/[id] — update an event. */
export const PATCH = adminUpdate("events.update", updateEvent);

/** DELETE /api/v1/admin/events/[id] — soft delete. */
export const DELETE = adminDelete("events.delete", deleteEvent);
