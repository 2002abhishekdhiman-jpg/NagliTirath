import type { Metadata } from "next";
import { requirePermission, can } from "@/lib/auth/context";
import { listTeachingsAdmin } from "@/lib/services/teaching.service";
import { parseListParams, flatSearchParams } from "@/lib/admin-params";
import { ResourceList } from "@/components/admin/resource-list";
import { teachingResource } from "@/components/admin/resources";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Teachings" };

export default async function AdminTeachingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requirePermission("teachings.read");
  const sp = await searchParams;
  const { items, meta } = await listTeachingsAdmin(parseListParams(sp));

  return (
    <ResourceList
      config={teachingResource}
      rows={items as unknown as Array<Record<string, unknown>>}
      meta={meta}
      searchParams={flatSearchParams(sp)}
      canCreate={can(ctx.permissions, ctx.roleKeys, "teachings.create")}
      canDelete={can(ctx.permissions, ctx.roleKeys, "teachings.delete")}
    />
  );
}
