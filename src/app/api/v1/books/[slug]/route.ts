import { publicItem } from "@/lib/api/factory";
import { getPublishedBook } from "@/lib/services/book.service";

/** GET /api/v1/books/[slug] — published book by slug. */
export const GET = publicItem(getPublishedBook);
