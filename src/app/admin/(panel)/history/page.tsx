import type { Metadata } from "next";
import { requirePermission, can } from "@/lib/auth/context";
import { listTimelineAdmin } from "@/lib/services/timeline.service";
import { ResourceList } from "@/components/admin/resource-list";
import { historyResource } from "@/components/admin/resources";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "History timeline" };

export default async function AdminHistoryPage() {
  const ctx = await requirePermission("history.read");
  const rows = await listTimelineAdmin();

  return (
    <ResourceList
      config={historyResource}
      rows={rows as unknown as Array<Record<string, unknown>>}
      meta={{ total: rows.length, page: 1, pageSize: Math.max(rows.length, 1), totalPages: 1 }}
      searchParams={{}}
      canCreate={can(ctx.permissions, ctx.roleKeys, "history.create")}
      canDelete={can(ctx.permissions, ctx.roleKeys, "history.delete")}
    />
  );
}
