import type { Metadata } from "next";
import { requirePermission, can } from "@/lib/auth/context";
import { listVideosAdmin } from "@/lib/services/media-content.service";
import { parseListParams, flatSearchParams } from "@/lib/admin-params";
import { ResourceList } from "@/components/admin/resource-list";
import { videoResource } from "@/components/admin/resources";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Video" };

export default async function AdminVideoPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requirePermission("video.read");
  const sp = await searchParams;
  const { items, meta } = await listVideosAdmin(parseListParams(sp));

  return (
    <ResourceList
      config={videoResource}
      rows={items as unknown as Array<Record<string, unknown>>}
      meta={meta}
      searchParams={flatSearchParams(sp)}
      canCreate={can(ctx.permissions, ctx.roleKeys, "video.create")}
      canDelete={can(ctx.permissions, ctx.roleKeys, "video.delete")}
    />
  );
}
