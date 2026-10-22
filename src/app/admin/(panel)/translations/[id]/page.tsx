import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/context";
import { prisma } from "@/lib/prisma";
import { ResourceForm } from "@/components/admin/resource-form";
import { translationResource } from "@/components/admin/resources";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Edit translation" };

export default async function AdminEditTranslationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("translations.manage");
  const { id } = await params;
  const row = await prisma.translation.findUnique({ where: { id: decodeURIComponent(id) } });
  if (!row) notFound();
  return <ResourceForm config={translationResource} initial={row as unknown as Record<string, unknown>} />;
}
