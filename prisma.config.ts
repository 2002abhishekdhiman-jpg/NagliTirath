import "dotenv/config";
import { defineConfig } from "prisma/config";

// Placeholder keeps `prisma generate` working on fresh checkouts (generate never
// connects). Commands that actually connect (migrate/db execute) fail with a
// clear connection error until .env is configured.
const url =
  process.env.DATABASE_URL ??
  "mysql://USER:PASSWORD@127.0.0.1:3306/nagli_tirath";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url,
  },
  migrations: {
    path: "prisma/migrations",
    seed: "pnpm exec tsx prisma/seed.ts",
  },
});
