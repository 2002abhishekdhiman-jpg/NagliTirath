import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/context";
import { getAudioAdmin } from "@/lib/services/media-content.service";
import { ResourceForm } from "@/components/admin/resource-form";
import { audioResource } from "@/components/admin/resources";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Edit audio track" };

export default async function AdminEditAudioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("audio.update");
  const { id } = await params;
  const row = await getAudioAdmin(decodeURIComponent(id));
  return <ResourceForm config={audioResource} initial={row as unknown as Record<string, unknown>} />;
}
