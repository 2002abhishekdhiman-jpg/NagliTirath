import type { Metadata } from "next";
import { requirePermission, can } from "@/lib/auth/context";
import { listTranslationsAdmin } from "@/lib/services/translation.service";
import { parseListParams, flatSearchParams } from "@/lib/admin-params";
import { ResourceList } from "@/components/admin/resource-list";
import { translationResource } from "@/components/admin/resources";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Translations" };

export default async function AdminTranslationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requirePermission("translations.manage");
  const sp = await searchParams;
  const { items, meta } = await listTranslationsAdmin(parseListParams(sp));

  return (
    <ResourceList
      config={translationResource}
      rows={items as unknown as Array<Record<string, unknown>>}
      meta={meta}
      searchParams={flatSearchParams(sp)}
      canCreate
      canDelete={can(ctx.permissions, ctx.roleKeys, "translations.manage")}
    />
  );
}
