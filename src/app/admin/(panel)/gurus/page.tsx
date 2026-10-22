import type { Metadata } from "next";
import { requirePermission, can } from "@/lib/auth/context";
import { listGurusAdmin } from "@/lib/services/guru.service";
import { parseListParams, flatSearchParams } from "@/lib/admin-params";
import { ResourceList } from "@/components/admin/resource-list";
import { guruResource } from "@/components/admin/resources";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Gurus & Saints" };

export default async function AdminGurusPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requirePermission("gurus.read");
  const sp = await searchParams;
  const { items, meta } = await listGurusAdmin(parseListParams(sp));

  return (
    <ResourceList
      config={guruResource}
      rows={items as unknown as Array<Record<string, unknown>>}
      meta={meta}
      searchParams={flatSearchParams(sp)}
      canCreate={can(ctx.permissions, ctx.roleKeys, "gurus.create")}
      canDelete={can(ctx.permissions, ctx.roleKeys, "gurus.delete")}
    />
  );
}
