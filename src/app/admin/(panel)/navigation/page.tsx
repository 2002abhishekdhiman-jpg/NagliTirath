import type { Metadata } from "next";
import { requirePermission, can } from "@/lib/auth/context";
import { prisma } from "@/lib/prisma";
import { ResourceList } from "@/components/admin/resource-list";
import { navigationResource } from "@/components/admin/resources";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Navigation" };

export default async function AdminNavigationPage() {
  const ctx = await requirePermission("navigation.read");
  const rows = await prisma.navigationItem.findMany({
    orderBy: [{ position: "asc" }, { sortOrder: "asc" }],
  });

  return (
    <ResourceList
      config={navigationResource}
      rows={rows as unknown as Array<Record<string, unknown>>}
      meta={{ total: rows.length, page: 1, pageSize: Math.max(rows.length, 1), totalPages: 1 }}
      searchParams={{}}
      canCreate={can(ctx.permissions, ctx.roleKeys, "navigation.create")}
      canDelete={can(ctx.permissions, ctx.roleKeys, "navigation.delete")}
    />
  );
}
