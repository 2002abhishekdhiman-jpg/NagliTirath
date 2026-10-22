import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/context";
import { ResourceForm } from "@/components/admin/resource-form";
import { historyResource } from "@/components/admin/resources";
import { guruOptions } from "@/lib/admin-options";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "New timeline entry" };

export default async function AdminNewHistoryPage() {
  await requirePermission("history.create");
  const options = { relatedGuruId: await guruOptions() };
  return <ResourceForm config={historyResource} options={options} />;
}
