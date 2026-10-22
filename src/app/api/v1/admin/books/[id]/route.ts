import "server-only";
import { adminItem, adminUpdate, adminDelete } from "@/lib/api/factory";
import { getBookAdmin, updateBook, deleteBook } from "@/lib/services/book.service";

/** GET /api/v1/admin/books/[id] — full book record. */
export const GET = adminItem("books.read", getBookAdmin);

/** PATCH /api/v1/admin/books/[id] — update a book. */
export const PATCH = adminUpdate("books.update", updateBook);

/** DELETE /api/v1/admin/books/[id] — soft delete. */
export const DELETE = adminDelete("books.delete", deleteBook);
