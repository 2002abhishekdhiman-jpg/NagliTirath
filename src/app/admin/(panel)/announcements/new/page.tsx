import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/context";
import { ResourceForm } from "@/components/admin/resource-form";
import { announcementResource } from "@/components/admin/resources";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "New announcement" };

export default async function AdminNewAnnouncementPage() {
  await requirePermission("announcements.create");
  return <ResourceForm config={announcementResource} />;
}
