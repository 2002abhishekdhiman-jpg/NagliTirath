import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/context";
import { prisma } from "@/lib/prisma";
import { ResourceForm } from "@/components/admin/resource-form";
import { historyResource } from "@/components/admin/resources";
import { guruOptions } from "@/lib/admin-options";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Edit timeline entry" };

export default async function AdminEditHistoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("history.update");
  const { id } = await params;
  const row = await prisma.timelineEntry.findFirst({
    where: { OR: [{ id: decodeURIComponent(id) }, { key: decodeURIComponent(id) }] },
  });
  if (!row) notFound();
  const options = { relatedGuruId: await guruOptions() };
  return <ResourceForm config={historyResource} initial={row as unknown as Record<string, unknown>} options={options} />;
}
