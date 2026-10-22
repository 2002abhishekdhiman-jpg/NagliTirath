import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/context";
import { getVideoAdmin } from "@/lib/services/media-content.service";
import { ResourceForm } from "@/components/admin/resource-form";
import { videoResource } from "@/components/admin/resources";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Edit video" };

export default async function AdminEditVideoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("video.update");
  const { id } = await params;
  const row = await getVideoAdmin(decodeURIComponent(id));
  return <ResourceForm config={videoResource} initial={row as unknown as Record<string, unknown>} />;
}
