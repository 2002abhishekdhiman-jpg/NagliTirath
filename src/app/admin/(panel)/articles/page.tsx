import type { Metadata } from "next";
import { requirePermission, can } from "@/lib/auth/context";
import { listArticlesAdmin } from "@/lib/services/article.service";
import { parseListParams, flatSearchParams } from "@/lib/admin-params";
import { ResourceList } from "@/components/admin/resource-list";
import { articleResource } from "@/components/admin/resources";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Articles" };

export default async function AdminArticlesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requirePermission("articles.read");
  const sp = await searchParams;
  const { items, meta } = await listArticlesAdmin(parseListParams(sp));

  return (
    <ResourceList
      config={articleResource}
      rows={items as unknown as Array<Record<string, unknown>>}
      meta={meta}
      searchParams={flatSearchParams(sp)}
      canCreate={can(ctx.permissions, ctx.roleKeys, "articles.create")}
      canDelete={can(ctx.permissions, ctx.roleKeys, "articles.delete")}
    />
  );
}
