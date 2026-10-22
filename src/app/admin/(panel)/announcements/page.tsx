import type { Metadata } from "next";
import { requirePermission, can } from "@/lib/auth/context";
import { listAnnouncementsAdmin } from "@/lib/services/site.service";
import { ResourceList } from "@/components/admin/resource-list";
import { announcementResource } from "@/components/admin/resources";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Announcements" };

export default async function AdminAnnouncementsPage() {
  const ctx = await requirePermission("announcements.read");
  const rows = await listAnnouncementsAdmin();

  return (
    <ResourceList
      config={announcementResource}
      rows={rows as unknown as Array<Record<string, unknown>>}
      meta={{ total: rows.length, page: 1, pageSize: Math.max(rows.length, 1), totalPages: 1 }}
      searchParams={{}}
      canCreate={can(ctx.permissions, ctx.roleKeys, "announcements.create")}
      canDelete={can(ctx.permissions, ctx.roleKeys, "announcements.delete")}
    />
  );
}
