import { z } from "zod";
import { publicList } from "@/lib/api/factory";
import { listBookCategories } from "@/lib/services/book.service";

/** GET /api/v1/books/categories — book categories with book counts. */
export const GET = publicList(z.object({}), () => listBookCategories());
