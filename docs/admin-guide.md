# Admin Guide

Sign in at **`/admin/login`** with the account created by the seed
(`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from `.env`).

The sidebar only shows sections your role may access — and the server independently
enforces the same permission on every request, so hidden ≠ optional.

## Roles

| Role | Access |
| --- | --- |
| **Super Admin** | Everything, including users, roles, settings and audit logs. The last active super admin cannot be deleted or demoted. |
| **Administrator** | All content, media, events, SEO and settings; not users/roles. |
| **Content Editor** | Create/edit pages, articles, teachings, books, events; publishing needs an explicit permission. |
| **Media Manager** | Media library, audio, video, gallery, announcements. |
| **Reviewer** | Read-only content + dashboard. |

Role → permission assignments are editable at **Roles & Permissions**; *Reset defaults* restores
the seeded mapping for built-in roles.

## Managing content

Every content screen (Pages, History, Gurus, Ashrams, Teachings, Articles, Books, Events, Audio,
Video, Gallery, Announcements, Navigation, Translations) follows the same pattern:

1. **List** — search box, status tabs, pagination. Row actions: *View* (public URL), *Edit*, *Delete*.
2. **New** — form with server-validated fields; the slug is derived from the title when left blank.
3. **Edit** — same form; deleted items show a **Restore** banner.

Fields mirror the Zod schemas in `src/lib/services/*`:

- `status` — `DRAFT` (hidden), `PUBLISHED` (live), `ARCHIVED` (hidden, retained).
  Events additionally support `CANCELLED` (requires a cancellation note).
- **Content** fields accept HTML; it is sanitised on save (scripts/styles stripped).
- **SEO** group — per-item title/description/OG image overriding the global defaults.
- **History entries require a verified date label *and* a source citation** — never invent dates.

## Media Manager (`/admin/media`)

- *Upload file* — images, audio, video, PDF (25 MB default limit; signatures verified).
- *Copy URL* — public delivery URL (`/api/v1/media/file/…`) for use in cover/portrait/file fields.
- *Edit meta* — alt text, caption, public visibility.
- *Delete* — refuses while the file is still referenced by content (unlink first, or the API's
  `?force=true` for stale references).

**Audio/Video items reference a media upload**: upload the file first, then pick it in the
track/video form. For videos prefer external provider URLs (YouTube/Vimeo).

## Gallery albums

Edit an album → **Album images**: *Add from library* (picker) or *Upload new* (uploads and
attaches in one step), arrow buttons reorder, caption/alt edit on blur, trash removes the image
from the album (the underlying file stays in the library).

## Events

Set start/end + time zone; published upcoming events appear on `/events`, the homepage and the
`.ics` calendar export. Past events move to the past-events list automatically.

## Contact submissions

`/admin/contact-submissions` — filter by status (`NEW → READ → REPLIED`, `SPAM`), open a message
to read it in full, change status or delete.

## SEO & Redirects

- **SEO defaults** — global title suffix and meta description used when an item has no override.
- **URL redirects** — database-driven 301/302/307/308 applied by the proxy on every request;
  used to preserve SEO for migrated pages from the original website.

## Users & Roles

- Create users with at least one role and a temporary password (*require change at next sign-in*).
- Reset any user's password (their sessions are revoked immediately).
- Suspended or soft-deleted users cannot sign in.
- Permission matrix: checkbox grid grouped by permission domain; *Select group* toggles a whole
  group at once.

## Settings

- `home.sections` — toggle homepage sections on/off.
- `visit.info` — address, map link, directions, timings, guidelines (shown on `/visit`).
- `site.contact`, `site.social` — public contact details / social links (JSON).
- `seo.defaults`, `site.languages`, `site.name`, `site.description`.
- Object settings render as field editors; anything else falls back to a JSON editor.

## Audit logs

Every login, create/update/delete, permission change and setting change is recorded with actor,
resource, IP and metadata. Filters: actor email, action (e.g. `page.update`), resource type.

## Translations

English is the default locale (edited on the entity itself). Add `hi` rows under
**Translations** with the entity type + entity ID to provide Hindi title/summary/body/SEO.
The language switcher only shows locales with verified translations — never fabricate them.
