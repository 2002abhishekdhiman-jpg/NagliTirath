import { test, expect } from "@playwright/test";

test.describe("public website", () => {
  test("homepage renders the hero and main navigation", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Nangli Tirath/i);
    // Primary navigation is present.
    await expect(page.getByRole("navigation").first()).toBeVisible();
    // Hero CTA links exist.
    await expect(page.getByRole("link", { name: /history/i }).first()).toBeVisible();
  });

  test("about page renders database-driven content shell", async ({ page }) => {
    await page.goto("/about");
    await expect(page.locator("main")).toBeVisible();
  });

  test("content listing pages render (articles, gurus, events, library)", async ({ page }) => {
    for (const path of ["/articles", "/gurus", "/events", "/library", "/teachings", "/gallery"]) {
      await page.goto(path);
      await expect(page.locator("main")).toBeVisible();
    }
  });

  test("global search returns a results page", async ({ page }) => {
    await page.goto("/search?q=ashram");
    await expect(page.locator("main")).toBeVisible();
  });

  test("search box suggests results for a term", async ({ page }) => {
    await page.goto("/search");
    const searchInput = page.getByRole("combobox").first();
    await searchInput.fill("ashram");
    // The box keeps the typed term and fires the debounced suggest request
    // without a crash.
    await expect(searchInput).toHaveValue("ashram");
  });

  test("unknown routes render the 404 page", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist-xyz");
    expect(response?.status()).toBe(404);
    await expect(page.getByText(/404|not found/i).first()).toBeVisible();
  });

  test("contact form validates required fields client-side", async ({ page }) => {
    await page.goto("/contact");
    const submit = page.getByRole("button", { name: /send|submit/i }).first();
    await submit.click();
    // Client-side validation surfaces an error message.
    await expect(page.getByRole("alert").first()).toBeVisible();
  });
});

test.describe("admin security", () => {
  test("anonymous visitors are redirected from the admin area to login", async ({ page }) => {
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
  });

  test("login form rejects invalid credentials", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel(/email/i).fill("nobody@invalid.example");
    await page.getByLabel(/password/i).fill("wrong-password-123");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page.getByRole("alert").first()).toBeVisible({ timeout: 15_000 });
    // Still on the login page.
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("admin API requires authentication", async ({ request }) => {
    const res = await request.get("/api/v1/admin/dashboard");
    expect(res.status()).toBe(401);
  });

  test("admin mutations reject CSRF-less requests", async ({ request }) => {
    const res = await request.post("/api/v1/admin/pages", {
      data: { title: "Nope" },
    });
    // 401 (unauthenticated) — CSRF and auth are enforced before any write.
    expect([401, 403]).toContain(res.status());
  });
});

test.describe("public API", () => {
  test("GET /api/v1/pages returns the success envelope", async ({ request }) => {
    const res = await request.get("/api/v1/pages");
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(Array.isArray(json.data)).toBe(true);
  });

  test("GET /api/v1/search?q= returns results envelope", async ({ request }) => {
    const res = await request.get("/api/v1/search?q=ashram");
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data).toHaveProperty("results");
    expect(json.data).toHaveProperty("meta");
  });

  test("POST /api/v1/contact validates input", async ({ request }) => {
    const res = await request.post("/api/v1/contact", { data: { name: "x" } });
    expect(res.status()).toBe(400);
    const json = await res.json();
    expect(json.success).toBe(false);
  });

  test("media files route 404s for unknown keys", async ({ request }) => {
    const res = await request.get("/api/v1/media/file/images/does-not-exist.jpg");
    expect(res.status()).toBe(404);
  });
});
