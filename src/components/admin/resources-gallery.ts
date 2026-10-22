import { CONTENT_STATUSES, type ResourceConfig } from "@/components/admin/types";

/** Gallery album resource config (list + album metadata form). */
export const albumResource: ResourceConfig = {
  key: "gallery",
  title: "Gallery Albums",
  singular: "album",
  basePath: "/admin/gallery",
  apiBase: "/api/v1/admin/gallery",
  permission: "gallery",
  statuses: [...CONTENT_STATUSES],
  viewHref: (row) => (row.status === "PUBLISHED" ? `/gallery/${row.slug}` : null),
  columns: [
    { key: "title", label: "Title" },
    { key: "slug", label: "Slug" },
    { key: "_count.images", label: "Images" },
    { key: "status", label: "Status" },
    { key: "updatedAt", label: "Updated" },
  ],
  fields: [
    { name: "title", label: "Title", type: "text", required: true },
    { name: "slug", label: "Slug", type: "text" },
    { name: "description", label: "Description", type: "textarea", rows: 3 },
    { name: "isFeatured", label: "Feature on homepage", type: "checkbox" },
    {
      name: "status",
      label: "Status",
      type: "select",
      required: true,
      options: CONTENT_STATUSES.map((s) => ({ value: s, label: s.charAt(0) + s.slice(1).toLowerCase() })),
    },
    { name: "sortOrder", label: "Sort order", type: "number" },
  ],
};
