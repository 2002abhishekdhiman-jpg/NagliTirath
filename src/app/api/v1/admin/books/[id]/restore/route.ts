import "server-only";
import { adminRestore } from "@/lib/api/factory";
import { restoreBook } from "@/lib/services/book.service";

/** POST /api/v1/admin/books/[id]/restore — restore a soft-deleted book. */
export const POST = adminRestore("books.update", restoreBook);
