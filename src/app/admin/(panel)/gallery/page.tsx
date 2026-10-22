import type { Metadata } from "next";
import { requirePermission, can } from "@/lib/auth/context";
import { listAlbumsAdmin } from "@/lib/services/media-content.service";
import { parseListParams, flatSearchParams } from "@/lib/admin-params";
import { ResourceList } from "@/components/admin/resource-list";
import { albumResource } from "@/components/admin/resources-gallery";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Gallery" };

export default async function AdminGalleryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requirePermission("gallery.read");
  const sp = await searchParams;
  const { items, meta } = await listAlbumsAdmin(parseListParams(sp));

  return (
    <ResourceList
      config={albumResource}
      rows={items as unknown as Array<Record<string, unknown>>}
      meta={meta}
      searchParams={flatSearchParams(sp)}
      canCreate={can(ctx.permissions, ctx.roleKeys, "gallery.create")}
      canDelete={can(ctx.permissions, ctx.roleKeys, "gallery.delete")}
    />
  );
}
