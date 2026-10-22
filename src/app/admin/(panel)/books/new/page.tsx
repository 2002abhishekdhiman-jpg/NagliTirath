import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/context";
import { ResourceForm } from "@/components/admin/resource-form";
import { bookResource } from "@/components/admin/resources";
import { bookCategoryOptions } from "@/lib/admin-options";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "New book" };

export default async function AdminNewBookPage() {
  await requirePermission("books.create");
  return <ResourceForm config={bookResource} options={{ categorySlug: await bookCategoryOptions() }} />;
}
