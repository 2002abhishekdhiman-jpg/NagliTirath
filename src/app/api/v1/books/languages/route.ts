import { z } from "zod";
import { publicList } from "@/lib/api/factory";
import { listBookLanguages } from "@/lib/services/book.service";

/** GET /api/v1/books/languages — distinct languages available in the library. */
export const GET = publicList(z.object({}), () => listBookLanguages());
