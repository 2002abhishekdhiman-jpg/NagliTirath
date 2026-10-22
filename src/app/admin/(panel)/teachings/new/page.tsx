import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/context";
import { ResourceForm } from "@/components/admin/resource-form";
import { teachingResource } from "@/components/admin/resources";
import { guruOptions } from "@/lib/admin-options";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "New teaching" };

export default async function AdminNewTeachingPage() {
  await requirePermission("teachings.create");
  return <ResourceForm config={teachingResource} options={{ guruId: await guruOptions() }} />;
}
