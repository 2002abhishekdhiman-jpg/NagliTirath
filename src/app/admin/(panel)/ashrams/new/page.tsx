import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/context";
import { ResourceForm } from "@/components/admin/resource-form";
import { ashramResource } from "@/components/admin/resources";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "New ashram" };

export default async function AdminNewAshramPage() {
  await requirePermission("ashrams.create");
  return <ResourceForm config={ashramResource} />;
}
