/**
 * Permission catalog + role mapping.
 *
 * Pure module: safe to import from server code, seed scripts and the admin UI
 * (no server-only imports, no secrets). Server-side authorization must always
 * re-check these keys — UI visibility is never sufficient.
 */

export const CRUD_ACTIONS = ["read", "create", "update", "delete", "publish"] as const;
export type CrudAction = (typeof CRUD_ACTIONS)[number];

/** Content entities that get `<entity>.<action>` granular permissions. */
export const CONTENT_ENTITIES = [
  "pages",
  "articles",
  "gurus",
  "ashrams",
  "teachings",
  "history",
  "books",
  "events",
  "audio",
  "video",
  "gallery",
  "announcements",
  "navigation",
] as const;
export type ContentEntity = (typeof CONTENT_ENTITIES)[number];

export const SYSTEM_PERMISSIONS = [
  { key: "dashboard.read", group: "dashboard", description: "View admin dashboard metrics" },
  { key: "media.manage", group: "media", description: "Upload, edit and delete media assets" },
  { key: "contact.manage", group: "contact", description: "Read and manage contact submissions" },
  { key: "settings.manage", group: "settings", description: "Change website settings" },
  { key: "users.manage", group: "users", description: "Manage user accounts" },
  { key: "roles.manage", group: "roles", description: "Manage roles and their permissions" },
  { key: "seo.manage", group: "seo", description: "Manage SEO metadata defaults" },
  { key: "redirects.manage", group: "seo", description: "Manage URL redirects" },
  { key: "audit.read", group: "audit", description: "View audit logs" },
  { key: "translations.manage", group: "translations", description: "Manage translated content" },
] as const;

export interface PermissionSeed {
  key: string;
  group: string;
  description: string;
}

/** Full permission catalog: granular CRUD per content entity + aggregates + system. */
export function buildPermissionCatalog(): PermissionSeed[] {
  const out: PermissionSeed[] = [];
  for (const entity of CONTENT_ENTITIES) {
    for (const action of CRUD_ACTIONS) {
      out.push({
        key: `${entity}.${action}`,
        group: entity,
        description: `${action} ${entity}`,
      });
    }
    out.push({
      key: `${entity}.manage`,
      group: entity,
      description: `Full management of ${entity} (implies all actions)`,
    });
  }
  for (const p of SYSTEM_PERMISSIONS) {
    out.push({ key: p.key, group: p.group, description: p.description });
  }
  return out;
}

export const SYSTEM_ROLES = [
  {
    key: "super_admin",
    name: "Super Admin",
    description: "Full authorized platform control. Implicitly permitted; the last super admin cannot be deleted or demoted.",
    isSystem: true,
  },
  {
    key: "admin",
    name: "Administrator",
    description: "Manages content, media, events, SEO and settings. Cannot manage users or roles.",
    isSystem: true,
  },
  {
    key: "editor",
    name: "Content Editor",
    description: "Creates and edits assigned content. Publishing requires an explicit publish permission.",
    isSystem: true,
  },
  {
    key: "media_manager",
    name: "Media Manager",
    description: "Uploads and manages media, audio, video and gallery content.",
    isSystem: true,
  },
  {
    key: "reviewer",
    name: "Reviewer",
    description: "Read-only access to content and dashboard for review purposes.",
    isSystem: true,
  },
] as const;

export type RoleKey = (typeof SYSTEM_ROLES)[number]["key"];

const allPermissionKeys = buildPermissionCatalog().map((p) => p.key);

const readKeys = CONTENT_ENTITIES.flatMap((e) => [`${e}.read`]);

/**
 * Default role → permission mapping (seeded; roles remain editable at runtime
 * through /admin/roles — changes there are stored in the database and win).
 */
export const ROLE_PERMISSIONS: Record<RoleKey, string[]> = {
  // Server also treats `super_admin` as an implicit allow (see can()).
  super_admin: allPermissionKeys,
  admin: [
    ...allPermissionKeys.filter(
      (k) => !["users.manage", "roles.manage"].includes(k)
    ),
  ],
  editor: [
    "dashboard.read",
    ...readKeys,
    "pages.create",
    "pages.update",
    "articles.create",
    "articles.update",
    "articles.publish",
    "teachings.create",
    "teachings.update",
    "books.create",
    "books.update",
    "events.create",
    "events.update",
    "media.manage",
    "translations.manage",
  ],
  media_manager: [
    "dashboard.read",
    ...readKeys,
    "media.manage",
    "audio.create",
    "audio.update",
    "audio.delete",
    "audio.publish",
    "video.create",
    "video.update",
    "video.delete",
    "video.publish",
    "gallery.create",
    "gallery.update",
    "gallery.delete",
    "gallery.publish",
    "announcements.update",
    "translations.manage",
  ],
  reviewer: ["dashboard.read", ...readKeys],
};

/**
 * Server-side permission check.
 *
 * @param permissions all permission keys held by the user (via their roles)
 * @param roleKeys    role keys held by the user
 * @param required    permission key to test, e.g. "articles.update"
 */
export function can(
  permissions: readonly string[],
  roleKeys: readonly string[],
  required: string
): boolean {
  if (roleKeys.includes("super_admin")) return true;
  if (permissions.includes(required)) return true;
  const [entity, action] = required.split(".");
  if (action && permissions.includes(`${entity}.manage`)) return true;
  // publish implies read for read-only checks is intentionally NOT granted:
  // reading must be explicit.
  return false;
}

/** Groups admin sidebar sections by required permission key. */
export const ADMIN_NAV: Array<{ href: string; label: string; permission: string }> = [
  { href: "/admin/dashboard", label: "Dashboard", permission: "dashboard.read" },
  { href: "/admin/pages", label: "Pages", permission: "pages.read" },
  { href: "/admin/navigation", label: "Navigation", permission: "navigation.read" },
  { href: "/admin/history", label: "History", permission: "history.read" },
  { href: "/admin/gurus", label: "Gurus & Saints", permission: "gurus.read" },
  { href: "/admin/ashrams", label: "Ashrams", permission: "ashrams.read" },
  { href: "/admin/teachings", label: "Teachings", permission: "teachings.read" },
  { href: "/admin/articles", label: "Articles", permission: "articles.read" },
  { href: "/admin/books", label: "Books & Library", permission: "books.read" },
  { href: "/admin/events", label: "Events", permission: "events.read" },
  { href: "/admin/audio", label: "Audio", permission: "audio.read" },
  { href: "/admin/video", label: "Video", permission: "video.read" },
  { href: "/admin/gallery", label: "Gallery", permission: "gallery.read" },
  { href: "/admin/media", label: "Media Manager", permission: "media.manage" },
  { href: "/admin/contact-submissions", label: "Contact Submissions", permission: "contact.manage" },
  { href: "/admin/announcements", label: "Announcements", permission: "announcements.read" },
  { href: "/admin/translations", label: "Translations", permission: "translations.manage" },
  { href: "/admin/seo", label: "SEO & Redirects", permission: "seo.manage" },
  { href: "/admin/users", label: "Users", permission: "users.manage" },
  { href: "/admin/roles", label: "Roles & Permissions", permission: "roles.manage" },
  { href: "/admin/audit-logs", label: "Audit Logs", permission: "audit.read" },
  { href: "/admin/settings", label: "Website Settings", permission: "settings.manage" },
];
