# Database Guide (MySQL + Prisma)

## 1. Create the database

Option A — bundled local instance (dev):

```bash
pnpm db:local            # self-contained MySQL 8 on 127.0.0.1:3307 (data in .local-mysql/)
pnpm db:local:stop       # stop it
```

It auto-creates `nagli_tirath`, `nagli_tirath_test` and the native-password app user.

Option B — your own MySQL 8:

```sql
CREATE DATABASE nagli_tirath CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE nagli_tirath_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'nagli'@'%' IDENTIFIED BY 'choose-a-strong-password';
GRANT ALL PRIVILEGES ON nagli_tirath.* TO 'nagli'@'%';
GRANT ALL PRIVILEGES ON nagli_tirath_test.* TO 'nagli'@'%';
```

## 2. Configure credentials

```bash
cp .env.example .env
# DATABASE_URL="mysql://USER:PASSWORD@HOST:3306/nagli_tirath"
# AUTH_SECRET="<openssl rand -hex 32>"
```

- `DATABASE_URL` is read only on the server (Prisma). Never prefix secrets with `NEXT_PUBLIC_`.
- Never commit `.env`.

## 3. Migrations

Migrations in `prisma/migrations/` are the **source of truth**.

```bash
pnpm db:migrate           # dev: create a new migration and apply it
pnpm db:deploy            # prod: apply pending migrations (no prompts)
npx prisma migrate status # inspect state
pnpm db:reset             # dev only: wipe + migrate + reseed
```

Never use `prisma db push` in production — it can't represent/roll back schema history safely.

## 4. Seed

```bash
pnpm db:seed
```

Idempotent (upserts by natural keys). It provisions:

- the full permission catalog + the five system roles and their default mappings;
- the super admin from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (dev-only extra role accounts
  when `NODE_ENV !== "production"`);
- site settings, header/footer navigation, announcement bar, privacy/terms pages.

Production credentials are never stored in seed data — supply them through the environment.

## 5. Connections & pooling

- The Prisma client (`src/lib/prisma.ts`) is a module-level singleton with a dev hot-reload
  guard, so connection pools aren't recreated on every reload.
- The adapter (`@prisma/adapter-mariadb`) pools over TCP; size your MySQL `max_connections`
  for the number of app instances you run.
- All DB-dependent handlers run on the Node.js runtime (no Edge runtime with MySQL).

## 6. Backups & restore

```bash
# backup (add --single-transaction for consistent online backups)
mysqldump -u USER -p --single-transaction --routines nagli_tirath > backup.sql

# restore
mysql -u USER -p nagli_tirath < backup.sql
```

Suggested: nightly dump with 30-day retention, plus a pre-deploy dump before `db:deploy`.
Test restores periodically — an untested backup is not a backup.

## 7. Schema overview

Content: `Page`, `PageRevision`, `NavigationItem`, `TimelineEntry`, `Guru`, `Ashram`,
`Teaching`, `Article`(+`ArticleCategory`/`ArticleTag`), `Book`(+`BookCategory`), `Event`,
`MediaAsset`, `AudioTrack`, `Video`, `GalleryAlbum`/`GalleryImage`, `Announcement`,
`Translation`, `ContactSubmission`.

Platform: `User`, `Role`, `Permission`, `UserRole`, `RolePermission`, `Session`,
`PasswordResetToken`, `SiteSetting`, `Redirect`, `AuditLog`.

Conventions: unique slugs, foreign keys with explicit `onDelete`, indexes on
`(status, deletedAt)` list paths, `createdAt`/`updatedAt` everywhere, soft deletion
(`deletedAt`) for recoverable content, and publication status enums.
