import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/context";
import { getTeachingAdmin } from "@/lib/services/teaching.service";
import { ResourceForm } from "@/components/admin/resource-form";
import { RestoreButton } from "@/components/admin/restore-button";
import { teachingResource } from "@/components/admin/resources";
import { guruOptions } from "@/lib/admin-options";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Edit teaching" };

export default async function AdminEditTeachingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("teachings.update");
  const { id } = await params;
  const row = await getTeachingAdmin(decodeURIComponent(id));

  return (
    <div className="flex flex-col gap-6">
      {row.deletedAt && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4">
          <p className="text-sm text-emerald-800">This teaching is in the trash.</p>
          <RestoreButton apiPath={`${teachingResource.apiBase}/${row.id}/restore`} />
        </div>
      )}
      <ResourceForm
        config={teachingResource}
        initial={row as unknown as Record<string, unknown>}
        options={{ guruId: await guruOptions() }}
      />
    </div>
  );
}
