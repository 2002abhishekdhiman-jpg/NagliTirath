import type { Metadata } from "next";
import { requirePermission, can } from "@/lib/auth/context";
import { listPagesAdmin } from "@/lib/services/page.service";
import { parseListParams, flatSearchParams } from "@/lib/admin-params";
import { ResourceList } from "@/components/admin/resource-list";
import { pageResource } from "@/components/admin/resources";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Pages" };

export default async function AdminPagesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requirePermission("pages.read");
  const sp = await searchParams;
  const { items, meta } = await listPagesAdmin(parseListParams(sp));

  return (
    <ResourceList
      config={pageResource}
      rows={items as unknown as Array<Record<string, unknown>>}
      meta={meta}
      searchParams={flatSearchParams(sp)}
      canCreate={can(ctx.permissions, ctx.roleKeys, "pages.create")}
      canDelete={can(ctx.permissions, ctx.roleKeys, "pages.delete")}
    />
  );
}
