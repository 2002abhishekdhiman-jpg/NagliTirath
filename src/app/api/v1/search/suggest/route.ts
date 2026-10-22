import { z } from "zod";
import { withErrors, ok } from "@/lib/errors";
import { searchRecord } from "@/lib/api/factory";
import { searchSuggestions } from "@/lib/services/search.service";

const querySchema = z.object({
  q: z.string().trim().min(2).max(200),
  limit: z.coerce.number().int().min(1).max(10).default(6),
});

/** GET /api/v1/search/suggest — debounced search suggestions for the search box. */
export const GET = withErrors(async (request: Request) => {
  const query = querySchema.parse(searchRecord(request));
  const suggestions = await searchSuggestions(query.q, query.limit);
  return ok(suggestions);
});
