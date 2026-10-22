# REST API Reference (v1)

Base URL: `/api/v1` · All responses use the JSON envelope:

```jsonc
// success
{ "success": true, "data": …, "meta": { /* lists only */ } }

// error
{ "success": false, "error": { "message": "…", "code": "validation_error", "details": [{ "path": "title", "message": "Title is required" }] } }
```

Error codes: `400` validation/bad request · `401` unauthenticated · `403` forbidden/CSRF ·
`404` not found · `409` conflict/slug exists · `413` upload too large · `415` unsupported media ·
`429` rate limited · `500` internal.

Admin endpoints additionally require:
1. a valid session cookie (`nt_session`), and
2. the `x-csrf-token` header echoing the `nt_csrf` cookie on every `POST`/`PATCH`/`PUT`/`DELETE`.

## Public content (no auth)

| Method | Path | Description |
| --- | --- | --- |
| GET | `/pages` | Published pages (sitemap-visible) |
| GET | `/pages/[slug]` | Page by slug |
| GET | `/gurus?featured=true` | Published gurus |
| GET | `/gurus/[slug]` | Guru biography |
| GET | `/ashrams` · `/ashrams/[slug]` | Ashrams |
| GET | `/teachings?page&pageSize&q&guru&language` | Teachings |
| GET | `/teachings/[slug]` | Teaching |
| GET | `/articles?page&pageSize&q&category&tag&language` | Articles |
| GET | `/articles/categories` | Categories with counts |
| GET | `/articles/[slug]` | Article |
| GET | `/books?page&pageSize&q&language&category&author&sort` | Library books |
| GET | `/books/categories` · `/books/languages` | Library facets |
| GET | `/books/[slug]` | Book |
| GET | `/events?view=upcoming\|past` | Events |
| GET | `/events/[slug]` | Event (`.ics` export lives at `/events/[slug]/export.ics`) |
| GET | `/audio?page&pageSize&q&category` | Audio tracks |
| GET | `/video?page&pageSize&q&category` | Videos |
| GET | `/gallery?featured&take` | Gallery albums |
| GET | `/gallery/[slug]` | Album with images |
| GET | `/search?q&type&page&pageSize` | Global search (results + counts + meta) |
| GET | `/search/suggest?q&limit` | Search-box suggestions |
| GET | `/media/file/[...key]` | Serves stored media (Range + ETag; public assets only) |
| POST | `/contact` | Contact form (same-origin + per-IP rate limit + honeypot) |

List query params: `page` (≥1), `pageSize` (≤50), `q` (search), plus entity filters.

## Authentication

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/auth/login` | `{ email, password }` → sets session + CSRF cookies. 10 req/15 min/IP; account lockout after 5 failures |
| POST | `/auth/logout` | CSRF required |
| GET | `/auth/me` | Current user, roles, permissions and effective access |
| POST | `/auth/forgot-password` | Always 200 (no enumeration). Without SMTP the link is logged (outbox mode) |
| POST | `/auth/reset-password` | `{ token, password, confirmPassword }` — revokes all sessions |
| POST | `/auth/change-password` | CSRF required; keeps the current session, revokes others |

## Admin (permission + CSRF)

List endpoints accept `page`, `pageSize`, `q`, `status` (`DRAFT|PUBLISHED|ARCHIVED|ALL`;
events use `DRAFT|PUBLISHED|CANCELLED`). Create → `201`; delete → soft delete where the entity
supports trash; `POST /<entity>/<id>/restore` restores.

| Entity | List/Create | Read/Update/Delete | Restore |
| --- | --- | --- | --- |
| Pages | `/admin/pages` | `/admin/pages/[id]` (GET/PATCH/DELETE) | `/admin/pages/[id]/restore` |
| Navigation | `/admin/navigation` | `/admin/navigation/[id]` (PATCH/DELETE) | — |
| History timeline | `/admin/history` | `/admin/history/[id]` | — |
| Gurus | `/admin/gurus` | `/admin/gurus/[id]` | `…/restore` |
| Ashrams | `/admin/ashrams` | `/admin/ashrams/[id]` | `…/restore` |
| Teachings | `/admin/teachings` | `/admin/teachings/[id]` | `…/restore` |
| Articles | `/admin/articles` | `/admin/articles/[id]` | `…/restore` |
| Article categories | `/admin/articles/categories` | `/admin/articles/categories/[id]` (DELETE) | — |
| Books | `/admin/books` | `/admin/books/[id]` | `…/restore` |
| Book categories | `/admin/books/categories` | `/admin/books/categories/[id]` (DELETE) | — |
| Events | `/admin/events` | `/admin/events/[id]` | `…/restore` |
| Audio | `/admin/audio` | `/admin/audio/[id]` | — |
| Video | `/admin/video` | `/admin/video/[id]` | — |
| Gallery albums | `/admin/gallery` | `/admin/gallery/[id]` | — |
| Album images | `POST /admin/gallery/[id]/images` | `/admin/gallery/images/[imageId]` (PATCH/DELETE) | — |
| Media | `/admin/media` (GET list, POST multipart `file`) | `/admin/media/[id]` (GET+usage/PATCH/DELETE `?force=`) | — |
| Announcements | `/admin/announcements` | `/admin/announcements/[id]` | — |
| Contact submissions | `/admin/contact-submissions` | `/admin/contact-submissions/[id]` (GET/PATCH status/DELETE) | — |
| Users | `/admin/users` | `/admin/users/[id]` · `POST /admin/users/[id]/password` | — |
| Roles | `/admin/roles` (GET/POST) | `/admin/roles/[id]` (PATCH/DELETE) · `PUT /admin/roles/[id]/permissions` · `POST /admin/roles/[id]/reset` | — |
| Redirects | `/admin/redirects` (GET/POST) | `/admin/redirects/[id]` (DELETE) | — |
| Settings | `/admin/settings` (GET) · `PUT /admin/settings` bulk `{ settings: [{key, value}] }` | — | — |
| Audit logs | `/admin/audit-logs?actor&action&resourceType` | — | — |
| Translations | `/admin/translations` | `/admin/translations/[id]` (DELETE) | — |
| Dashboard | `GET /admin/dashboard` | — | — |

### Uploads

```
POST /api/v1/admin/media
Content-Type: multipart/form-data
fields: file (required), alt?, caption?, isPublic?
```

Allowed: jpg/png/webp/gif, mp3/m4a/wav/ogg, mp4/webm, pdf — max `MAX_UPLOAD_MB` (25 default),
extension + declared MIME + magic-byte signature all verified.

### Permissions

Permission keys (`entity.action` plus `entity.manage` aggregates and system keys such as
`users.manage`, `roles.manage`, `settings.manage`, `audit.read`) are defined in
`src/lib/permissions.ts`, seeded into the database, and enforced by `requirePermission`
inside every admin route — `super_admin` is implicitly allowed everything.
