# Nangli Tirath — Spiritual Heritage Website

A complete, production-oriented website for **Nangli Tirath (Nangli Dham)** with a premium warm-editorial
design, a database-driven content platform and a full admin panel — built as **one Next.js application**
(App Router, Node.js runtime) with **MySQL + Prisma**.

## Features

### Public website (all database-driven)
- Homepage with admin-managed announcement bar, hero, heritage intro, wisdom split, gurus,
  historical timeline, ashrams, events, library, audio/video showcase, gallery and visitor info
- `/about`, `/history`, `/gurus(+detail)`, `/ashrams(+detail)`, `/teachings(+detail)`,
  `/events(+detail, .ics export)`, `/library(+book detail)`, `/articles(+detail)`,
  `/media`, `/media/audio`, `/media/video`, `/gallery(+album detail)`, `/visit`, `/contact`,
  `/search`, `/privacy-policy`, `/terms`, `/sitemap`
- Global search with debounced suggestions across pages, articles, gurus, ashrams, teachings,
  books, events, audio and video
- Functional contact form (validation, honeypot, per-IP rate limiting, admin inbox)
- GSAP ScrollTrigger reveals + Framer Motion animations with reduced-motion support
- SEO: metadata, canonical URLs, Open Graph, XML sitemap, robots, JSON-LD structured data,
  breadcrumbs, 404s and database-driven 301 redirects

### Admin panel (`/admin`, permission-gated)
- Dashboard with **real database metrics** (no hardcoded numbers)
- Full CRUD with draft/publish states and soft-delete + restore for: pages (with revision
  history), navigation, history timeline, gurus, ashrams, teachings, articles (+categories/tags),
  books (+categories), events, audio, video, gallery albums (+image ordering/captions), announcements,
  translations
- Media manager: validated uploads (MIME + magic-byte checks), library, copy-public-URL,
  alt/caption editing, reference-checked deletes
- Contact submissions inbox with status workflow
- SEO panel: global metadata defaults + URL redirect manager
- Users, roles and a granular permission matrix (server-enforced)
- Site settings editor (homepage sections, visit info, contact/social, SEO defaults)
- Audit logs for every administrative action
- Secure login/logout, forgot/reset password, own-password change

### Security
- Argon2id password hashing, HttpOnly session cookies (Secure in production), DB-backed sessions
- CSRF double-submit token on every admin mutation, same-origin checks on public POSTs
- Server-side authorization on **every** endpoint (`requirePermission`), last-super-admin protection
- Per-IP rate limiting on login/forgot/reset/contact, account lockout after repeated failures
- Input validation with Zod, HTML sanitisation, Prisma parameterisation, upload signature checks
- Security headers (nosniff, frame denial, HSTS, referrer/permissions policy)

## Tech stack

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript (strict) · Tailwind CSS 4 ·
Prisma ORM + MySQL · GSAP + Framer Motion · React Hook Form + Zod · Lucide icons ·
Argon2 · Vitest + Testing Library · Playwright

## Quick start

```bash
pnpm install                 # installs deps + prisma generate

# 1. Database — either use the bundled local instance…
pnpm db:local                # self-contained MySQL 8 on 127.0.0.1:3307
#    …or your own MySQL: CREATE DATABASE nagli_tirath; then set DATABASE_URL in .env

cp .env.example .env         # then edit DATABASE_URL / AUTH_SECRET / SEED_ADMIN_*

pnpm db:migrate               # create/apply migrations
pnpm db:seed                  # permissions, roles, admin user, settings, nav, seed content

pnpm dev                      # http://localhost:3000
```

**Admin:** open [`http://localhost:3000/admin/login`](http://localhost:3000/admin/login) and sign in
with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from `.env`
(default dev values: `admin@nanglitirath.local` / `ChangeMe_Dev123!` — change them).
Dev-only role accounts (editor/media/reviewer/administrator) are seeded with the same password.

## Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Development server |
| `pnpm build` | Production build (`prisma generate && next build`) |
| `pnpm start` | Serve the production build |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript (`tsc --noEmit`) |
| `pnpm test` | Vitest unit + component tests |
| `pnpm test:e2e` | Playwright end-to-end smoke tests |
| `pnpm db:migrate` | Create/apply a dev migration |
| `pnpm db:deploy` | Apply migrations (production) |
| `pnpm db:seed` | Idempotent development/bootstrap seed |
| `pnpm db:reset` | Reset schema + reseed (dev only) |
| `pnpm db:local` / `db:local:stop` | Manage the bundled local MySQL instance |
| `pnpm db:studio` | Prisma Studio |

## Architecture

```
prisma/            schema, migrations, idempotent seed
src/
  app/
    (website)/     public pages (Server Components by default)
    admin/
      (auth)/      login, forgot-password, reset-password
      (panel)/     protected dashboard + all management screens
    api/v1/        REST API: public reads, auth, admin CRUD
  components/
    admin/         admin shell, generic resource list/form, bespoke managers
    home|layout|media|ui|forms|animations|content|search
  lib/
    api/           route-handler factories (validation → auth → CSRF → service)
    services/      business logic + Prisma data access (server-only)
    auth/          sessions, password hashing, request context
    schemas/       shared Zod schemas (client + server)
  proxy.ts         Next 16 proxy: DB redirects, admin gate, security headers
tests/             unit (vitest) + e2e (playwright)
docs/              API reference, admin guide, database guide, migration report
```

**Rules of the architecture**

- Route handlers stay thin: validate → `requirePermission` → service → envelope.
  Business logic lives in `src/lib/services/*` (audited, permission-checked, cached where safe).
- Prisma and secrets are server-only — never imported by Client Components.
- All admin mutations require the session **and** the CSRF header; the UI's fetch helper
  (`src/components/admin/api.ts`) attaches it automatically.

## Testing

```bash
pnpm test          # unit + component tests (vitest, jsdom)
pnpm test:e2e      # end-to-end smoke tests (needs dev server + database)
```

E2E covers public pages, search, 404s, contact validation, the anonymous admin gate,
401/CSRF enforcement on admin APIs and the public API envelopes.

## Documentation

- [`docs/api.md`](docs/api.md) — REST API reference
- [`docs/admin-guide.md`](docs/admin-guide.md) — managing content in the admin panel
- [`docs/database.md`](docs/database.md) — MySQL setup, migrations, seed, backups
- [`docs/migration-report.md`](docs/migration-report.md) — content migration audit of the
  original website

## Deployment

1. Provision MySQL 8 and create the database (`docs/database.md`).
2. Set environment variables (never commit them; never prefix secrets with `NEXT_PUBLIC_`):
   `DATABASE_URL`, `AUTH_SECRET` (≥ 32 random chars), `NEXT_PUBLIC_SITE_URL`,
   optional `SMTP_*` for password-reset email, `UPLOAD_DIR`/`MAX_UPLOAD_MB` for media.
3. Build and migrate:
   ```bash
   pnpm install --frozen-lockfile
   pnpm db:deploy        # prisma migrate deploy (never db push in production)
   pnpm db:seed          # first deploy only (bootstrap admin)
   pnpm build
   pnpm start
   ```
4. Point `NEXT_PUBLIC_SITE_URL` at the canonical domain (it powers redirects, reset links and
   canonical/OG metadata).
5. Serve uploads from a persistent volume — in production point `UPLOAD_DIR` at a mounted volume
   or swap `src/lib/storage.ts` for S3-compatible object storage (the interface is deliberately small).
6. Put the app behind HTTPS (HSTS header is already configured) and enable daily MySQL backups.

## Content authenticity

Historical dates, biographies and quotations must be sourced — the admin forms for timeline
entries require a citation, and unverified content is kept as a draft. Temporary placeholder
images live in `public/images/placeholders/` and are replaceable through the media library.
