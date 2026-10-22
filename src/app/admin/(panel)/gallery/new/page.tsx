import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/context";
import { ResourceForm } from "@/components/admin/resource-form";
import { albumResource } from "@/components/admin/resources-gallery";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "New album" };

export default async function AdminNewAlbumPage() {
  await requirePermission("gallery.create");
  return <ResourceForm config={albumResource} />;
}
