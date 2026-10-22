import type { Metadata } from "next";
import { requirePermission, can } from "@/lib/auth/context";
import { listBooksAdmin } from "@/lib/services/book.service";
import { parseListParams, flatSearchParams } from "@/lib/admin-params";
import { ResourceList } from "@/components/admin/resource-list";
import { bookResource } from "@/components/admin/resources";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Library books" };

export default async function AdminBooksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requirePermission("books.read");
  const sp = await searchParams;
  const { items, meta } = await listBooksAdmin(parseListParams(sp));

  return (
    <ResourceList
      config={bookResource}
      rows={items as unknown as Array<Record<string, unknown>>}
      meta={meta}
      searchParams={flatSearchParams(sp)}
      canCreate={can(ctx.permissions, ctx.roleKeys, "books.create")}
      canDelete={can(ctx.permissions, ctx.roleKeys, "books.delete")}
    />
  );
}
