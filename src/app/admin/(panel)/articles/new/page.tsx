import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/context";
import { ResourceForm } from "@/components/admin/resource-form";
import { articleResource } from "@/components/admin/resources";
import { articleCategoryOptions } from "@/lib/admin-options";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "New article" };

export default async function AdminNewArticlePage() {
  await requirePermission("articles.create");
  return <ResourceForm config={articleResource} options={{ categorySlug: await articleCategoryOptions() }} />;
}
