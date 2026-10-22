/**
 * Admin resource metadata — pure types + config helpers shared by server
 * list pages and the client form. No server-only imports (client-safe).
 */

export type FieldType =
  | "text"
  | "textarea"
  | "richtext"
  | "url"
  | "email"
  | "password"
  | "number"
  | "datetime"
  | "select"
  | "checkbox"
  | "media";

export interface FieldSpec {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  hint?: string;
  placeholder?: string;
  rows?: number;
  options?: Array<{ value: string; label: string }>;
  /** Media picker kind for `media` fields. */
  mediaKind?: "IMAGE" | "AUDIO" | "VIDEO" | "DOCUMENT";
  /** Comma-separated input rendered as a string array (e.g. tags). */
  csv?: boolean;
  /** Group label — fields sharing a group render in a titled block. */
  group?: string;
}

export interface ColumnSpec {
  key: string;
  label: string;
}

export interface ResourceConfig {
  /** Machine key, e.g. "pages". */
  key: string;
  /** Plural display title, e.g. "Pages". */
  title: string;
  /** Singular label, e.g. "page". */
  singular: string;
  /** Admin route base, e.g. "/admin/pages". */
  basePath: string;
  /** REST base, e.g. "/api/v1/admin/pages". */
  apiBase: string;
  /** Permission prefix, e.g. "pages" (→ pages.read / pages.create / …). */
  permission: string;
  columns: ColumnSpec[];
  fields: FieldSpec[];
  /** Status filter tabs (empty = no status filter). */
  statuses?: string[];
  /** Row is soft-deleted → restore action offered. */
  canRestore?: boolean;
  /** Public view URL for a row (null when there is no public detail page). */
  viewHref?: (row: Record<string, unknown>) => string | null;
}

export const CONTENT_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export const EVENT_STATUSES = ["DRAFT", "PUBLISHED", "CANCELLED"] as const;

/** Shared SEO field block (appended to content entity forms). */
export const SEO_FIELDS: FieldSpec[] = [
  { name: "seoTitle", label: "SEO title", type: "text", hint: "Up to 70 characters", group: "SEO" },
  {
    name: "seoDescription",
    label: "SEO description",
    type: "textarea",
    rows: 2,
    hint: "Up to 170 characters — used for search results and social cards",
    group: "SEO",
  },
  { name: "seoImage", label: "SEO image URL", type: "url", hint: "Social sharing image", group: "SEO" },
];
