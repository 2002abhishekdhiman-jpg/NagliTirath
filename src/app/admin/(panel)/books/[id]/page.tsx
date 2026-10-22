import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/context";
import { getBookAdmin } from "@/lib/services/book.service";
import { ResourceForm } from "@/components/admin/resource-form";
import { RestoreButton } from "@/components/admin/restore-button";
import { bookResource } from "@/components/admin/resources";
import { bookCategoryOptions } from "@/lib/admin-options";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Edit book" };

export default async function AdminEditBookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("books.update");
  const { id } = await params;
  const row = await getBookAdmin(decodeURIComponent(id));

  return (
    <div className="flex flex-col gap-6">
      {row.deletedAt && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4">
          <p className="text-sm text-emerald-800">This book is in the trash.</p>
          <RestoreButton apiPath={`${bookResource.apiBase}/${row.id}/restore`} />
        </div>
      )}
      <ResourceForm
        config={bookResource}
        initial={row as unknown as Record<string, unknown>}
        options={{ categorySlug: await bookCategoryOptions() }}
      />
    </div>
  );
}
