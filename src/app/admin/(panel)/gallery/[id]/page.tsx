import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/context";
import { getAlbumAdmin } from "@/lib/services/media-content.service";
import { ResourceForm } from "@/components/admin/resource-form";
import { AlbumImages } from "@/components/admin/album-images";
import { albumResource } from "@/components/admin/resources-gallery";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Edit album" };

export default async function AdminEditAlbumPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("gallery.update");
  const { id } = await params;
  const row = await getAlbumAdmin(decodeURIComponent(id));
  const images = (row.images ?? []) as Array<{
    id: string;
    caption: string | null;
    alt: string;
    sortOrder: number;
    mediaAsset: { key: string } | null;
  }>;

  return (
    <div className="flex flex-col gap-6">
      <ResourceForm config={albumResource} initial={row as unknown as Record<string, unknown>} />
      <AlbumImages albumId={row.id} initialImages={images} />
    </div>
  );
}
