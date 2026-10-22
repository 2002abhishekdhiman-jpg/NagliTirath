import { defineConfig, devices } from "@playwright/test";

/**
 * E2E smoke tests.
 *
 * By default starts the Next.js dev server on :3000 (requires the local
 * MySQL instance: `pnpm db:local` then `pnpm db:migrate && pnpm db:seed`).
 * Set E2E_BASE_URL to test an already-running deployment instead.
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "pnpm dev",
        url: baseURL,
        reuseExistingServer: true,
        timeout: 240_000,
      },
});
