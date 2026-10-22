import type { Metadata } from "next";
import { requirePermission, can } from "@/lib/auth/context";
import { listEventsAdmin } from "@/lib/services/event.service";
import { parseListParams, flatSearchParams } from "@/lib/admin-params";
import { ResourceList } from "@/components/admin/resource-list";
import { eventResource } from "@/components/admin/resources";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Events" };

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requirePermission("events.read");
  const sp = await searchParams;
  const { items, meta } = await listEventsAdmin(parseListParams(sp));

  return (
    <ResourceList
      config={eventResource}
      rows={items as unknown as Array<Record<string, unknown>>}
      meta={meta}
      searchParams={flatSearchParams(sp)}
      canCreate={can(ctx.permissions, ctx.roleKeys, "events.create")}
      canDelete={can(ctx.permissions, ctx.roleKeys, "events.delete")}
    />
  );
}
