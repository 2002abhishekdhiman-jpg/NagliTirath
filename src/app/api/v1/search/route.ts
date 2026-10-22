import { z } from "zod";
import { withErrors, ok } from "@/lib/errors";
import { searchRecord } from "@/lib/api/factory";
import { globalSearch } from "@/lib/services/search.service";

const querySchema = z.object({
  q: z.string().trim().min(1, "Enter a search term").max(200),
  type: z
    .enum([
      "all",
      "pages",
      "articles",
      "gurus",
      "ashrams",
      "teachings",
      "books",
      "events",
      "audio",
      "video",
    ])
    .default("all"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

/** GET /api/v1/search — global content search across all public entities. */
export const GET = withErrors(async (request: Request) => {
  const query = querySchema.parse(searchRecord(request));
  const outcome = await globalSearch(query);
  return ok(outcome);
});
