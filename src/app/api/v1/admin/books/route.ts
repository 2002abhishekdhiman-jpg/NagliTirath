import "server-only";
import { adminList, adminCreate, adminListQuerySchema } from "@/lib/api/factory";
import { listBooksAdmin, createBook } from "@/lib/services/book.service";

/** GET /api/v1/admin/books — paginated admin list. */
export const GET = adminList("books.read", adminListQuerySchema, listBooksAdmin);

/** POST /api/v1/admin/books — create a library book. */
export const POST = adminCreate("books.create", createBook);
