import { z } from "zod";
import { withErrors, ok, okList } from "@/lib/errors";
import { searchRecord } from "@/lib/api/factory";
import { listUpcomingEvents, listPastEvents } from "@/lib/services/event.service";

const querySchema = z.object({
  view: z.enum(["upcoming", "past"]).default("upcoming"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
  q: z.string().trim().max(200).optional(),
});

/** GET /api/v1/events — upcoming or past events. */
export const GET = withErrors(async (request: Request) => {
  const query = querySchema.parse(searchRecord(request));
  if (query.view === "upcoming") {
    const items = await listUpcomingEvents(query.pageSize);
    return ok(items);
  }
  const { items, meta } = await listPastEvents(query);
  return okList(items, meta);
});
