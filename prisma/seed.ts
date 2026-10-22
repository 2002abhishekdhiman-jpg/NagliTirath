/**
 * Development / bootstrap seed.
 *
 * Idempotent: safe to run repeatedly (upserts by natural keys).
 * Contains NO production credentials — super admin credentials come from
 * .env (SEED_ADMIN_*) and are documented as development-only defaults.
 *
 * Run: pnpm db:seed
 */
import "dotenv/config";
import argon2 from "argon2";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import {
  buildPermissionCatalog,
  ROLE_PERMISSIONS,
  SYSTEM_ROLES,
} from "../src/lib/permissions";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const prisma = new PrismaClient({
  adapter: new PrismaMariaDb(connectionString),
});

async function seedPermissions() {
  const catalog = buildPermissionCatalog();
  for (const p of catalog) {
    await prisma.permission.upsert({
      where: { key: p.key },
      update: { group: p.group, description: p.description },
      create: p,
    });
  }
  console.log(`permissions: ${catalog.length} ensured`);
  return catalog;
}

async function seedRoles() {
  for (const r of SYSTEM_ROLES) {
    await prisma.role.upsert({
      where: { key: r.key },
      update: { name: r.name, description: r.description, isSystem: r.isSystem },
      create: { key: r.key, name: r.name, description: r.description, isSystem: r.isSystem },
    });
  }
  console.log(`roles: ${SYSTEM_ROLES.length} ensured`);

  const allPermissions = await prisma.permission.findMany({ select: { id: true, key: true } });
  const byKey = new Map(allPermissions.map((p) => [p.key, p]));

  for (const [roleKey, permKeys] of Object.entries(ROLE_PERMISSIONS)) {
    const role = await prisma.role.findUniqueOrThrow({ where: { key: roleKey } });
    // Reconcile to the default mapping (seed = source of defaults).
    const desired = permKeys.filter((k) => byKey.has(k));
    const desiredSet = new Set(desired);
    const existing = await prisma.rolePermission.findMany({ where: { roleId: role.id } });
    const existingKeys = existing
      .map((rp) => allPermissions.find((p) => p.id === rp.permissionId)?.key)
      .filter((k): k is string => Boolean(k));
    const existingSet = new Set(existingKeys);
    for (const key of desired) {
      if (!existingSet.has(key)) {
        await prisma.rolePermission.create({
          data: { roleId: role.id, permissionId: byKey.get(key)!.id },
        });
      }
    }
    for (const key of existingKeys) {
      if (!desiredSet.has(key)) {
        const perm = byKey.get(key)!;
        await prisma.rolePermission.delete({
          where: { roleId_permissionId: { roleId: role.id, permissionId: perm.id } },
        });
      }
    }
  }
  console.log("role ↔ permission mappings ensured");
}

async function seedUsers() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@nanglitirath.local";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe_Dev123!";
  const adminName = process.env.SEED_ADMIN_NAME ?? "Super Admin";

  const adminHash = await argon2.hash(adminPassword, { type: argon2.argon2id });
  const superRole = await prisma.role.findUniqueOrThrow({ where: { key: "super_admin" } });

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { name: adminName },
    create: { email: adminEmail, name: adminName, passwordHash: adminHash },
  });
  await ensureRole(admin.id, superRole.id);

  // Development-only reviewer/editor accounts so role behaviour can be tested
  // without touching the super admin. Documented in README; change in prod.
  if (process.env.NODE_ENV !== "production") {
    const devAccounts: Array<{ email: string; name: string; role: string }> = [
      { email: "editor@nanglitirath.local", name: "Dev Editor", role: "editor" },
      { email: "media@nanglitirath.local", name: "Dev Media Manager", role: "media_manager" },
      { email: "reviewer@nanglitirath.local", name: "Dev Reviewer", role: "reviewer" },
      { email: "administrator@nanglitirath.local", name: "Dev Administrator", role: "admin" },
    ];
    const devHash = await argon2.hash(adminPassword, { type: argon2.argon2id });
    for (const acc of devAccounts) {
      const user = await prisma.user.upsert({
        where: { email: acc.email },
        update: { name: acc.name },
        create: { email: acc.email, name: acc.name, passwordHash: devHash },
      });
      const role = await prisma.role.findUniqueOrThrow({ where: { key: acc.role } });
      await ensureRole(user.id, role.id);
    }
    console.log(`dev accounts ensured (password from SEED_ADMIN_PASSWORD)`);
  }
  console.log(`super admin ensured: ${adminEmail}`);
}

async function ensureRole(userId: string, roleId: string) {
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId, roleId } },
    update: {},
    create: { userId, roleId },
  });
}

async function seedSettings() {
  const settings: Array<{
    key: string;
    value: unknown;
    group: string;
    isPublic: boolean;
    description: string;
  }> = [
    {
      key: "site.name",
      value: "Nangli Tirath",
      group: "general",
      isPublic: true,
      description: "Website title",
    },
    {
      key: "site.description",
      value:
        "Official website of Nangli Tirath (Nangli Dham) — history, gurus, teachings, digital library, media and visitor information.",
      group: "general",
      isPublic: true,
      description: "Default meta description",
    },
    {
      key: "site.languages",
      value: ["en", "hi"],
      group: "general",
      isPublic: true,
      description: "Supported UI/content languages (ISO codes)",
    },
    {
      key: "site.social",
      value: {},
      group: "general",
      isPublic: true,
      description: "Official social media URLs — leave empty until verified official accounts are confirmed",
    },
    {
      key: "site.contact",
      value: {},
      group: "contact",
      isPublic: true,
      description: "Public contact details — empty until verified from official sources",
    },
    {
      key: "home.sections",
      value: {
        announcement: true,
        intro: true,
        wisdom: true,
        gurus: true,
        timeline: true,
        ashrams: true,
        events: true,
        library: true,
        media: true,
        gallery: true,
        visit: true,
      },
      group: "homepage",
      isPublic: true,
      description: "Homepage section visibility toggles",
    },
    {
      key: "seo.defaults",
      value: { titleSuffix: " | Nangli Tirath", description: "" },
      group: "seo",
      isPublic: true,
      description: "Default SEO title suffix and description",
    },
    {
      key: "visit.info",
      value: {
        address: "",
        mapUrl: "",
        directions: "",
        timings: "",
        guidelines: "",
        note: "Visitor details are pending verification against the original website — fill via /admin/settings.",
      },
      group: "visit",
      isPublic: true,
      description: "Visitor information shown on /visit and the homepage",
    },
  ];
  for (const s of settings) {
    await prisma.siteSetting.upsert({
      where: { key: s.key },
      update: { value: s.value as object, group: s.group, isPublic: s.isPublic },
      create: {
        key: s.key,
        value: s.value as object,
        group: s.group,
        isPublic: s.isPublic,
        description: s.description,
      },
    });
  }
  console.log(`settings: ${settings.length} ensured`);
}

async function seedNavigation() {
  const header: Array<[string, string, number, string?]> = [
    ["Home", "/", 0],
    ["About", "/about", 10],
    ["History", "/history", 20],
    ["Gurus", "/gurus", 30],
    ["Library", "/library", 40],
    ["Media", "/media", 50],
    ["Events", "/events", 60],
    ["Visit Us", "/visit", 70],
  ];
  const footer: Array<[string, string, number, string?]> = [
    ["Teachings", "/teachings", 0],
    ["Ashrams", "/ashrams", 10],
    ["Articles", "/articles", 20],
    ["Gallery", "/gallery", 30],
    ["Contact", "/contact", 40],
    ["Privacy Policy", "/privacy-policy", 50],
    ["Terms of Use", "/terms", 60],
    ["Sitemap", "/sitemap", 70],
  ];
  for (const [label, href, sortOrder] of header) {
    const existing = await prisma.navigationItem.findFirst({ where: { href, position: "HEADER", locale: "en" } });
    if (existing) {
      await prisma.navigationItem.update({ where: { id: existing.id }, data: { label, sortOrder, visible: true } });
    } else {
      await prisma.navigationItem.create({ data: { label, href, sortOrder, position: "HEADER" } });
    }
  }
  for (const [label, href, sortOrder] of footer) {
    const existing = await prisma.navigationItem.findFirst({ where: { href, position: "FOOTER", locale: "en" } });
    if (existing) {
      await prisma.navigationItem.update({ where: { id: existing.id }, data: { label, sortOrder, visible: true } });
    } else {
      await prisma.navigationItem.create({ data: { label, href, sortOrder, position: "FOOTER" } });
    }
  }
  console.log("navigation items ensured");
}

async function seedAnnouncement() {
  const existing = await prisma.announcement.findFirst({ where: { sortOrder: 0 } });
  if (existing) {
    await prisma.announcement.update({
      where: { id: existing.id },
      data: { active: true },
    });
  } else {
    await prisma.announcement.create({
      data: {
        message:
          "Welcome to the official website of Nangli Tirath. Explore our history, teachings and visitor information.",
        linkHref: "/about",
        linkLabel: "Learn more",
        active: true,
        sortOrder: 0,
      },
    });
  }
  console.log("announcement ensured");
}

async function seedStaticPages() {
  const pages: Array<{ slug: string; title: string; description: string; body: string }> = [
    {
      slug: "privacy-policy",
      title: "Privacy Policy",
      description: "How this website handles your data.",
      body: [
        "<h2>What we collect</h2>",
        "<p>This website stores the information you voluntarily submit through the contact form (name, email address, subject and message) so that administrators can respond to your enquiry. Submitted details are never published or shared publicly.</p>",
        "<h2>Cookies and sessions</h2>",
        "<p>Registered administrators receive an HttpOnly session cookie used solely for authenticating with the admin area. Public visitors do not receive tracking cookies.</p>",
        "<h2>Analytics</h2>",
        "<p>This deployment does not include third-party analytics or advertising trackers unless explicitly configured by the site administrators.</p>",
        "<h2>Contact</h2>",
        "<p>To request deletion of data you have submitted, use the contact form on this website.</p>",
      ].join("\n"),
    },
    {
      slug: "terms",
      title: "Terms of Use",
      description: "Terms governing the use of this website.",
      body: [
        "<h2>Content and attribution</h2>",
        "<p>The articles, biographies, photographs and publications on this website are provided for spiritual and informational purposes. Historical information is presented with its sources where available.</p>",
        "<h2>Permitted use</h2>",
        "<p>You may read and share links to the content of this website with attribution. Downloads of publications are offered only where the rights holder has permitted them.</p>",
        "<h2>External links</h2>",
        "<p>This website may link to external resources. We are not responsible for the content or availability of external sites.</p>",
      ].join("\n"),
    },
  ];
  for (const p of pages) {
    await prisma.page.upsert({
      where: { slug: p.slug },
      update: { title: p.title, description: p.description, body: p.body },
      create: {
        slug: p.slug,
        title: p.title,
        description: p.description,
        body: p.body,
        status: "PUBLISHED",
        publishedAt: new Date(),
        seoTitle: p.title,
        seoDescription: p.description,
      },
    });
  }
  console.log(`static pages ensured: ${pages.map((p) => p.slug).join(", ")}`);
}

async function main() {
  console.log("seeding Nangli Tirath …");
  await seedPermissions();
  await seedRoles();
  await seedUsers();
  await seedSettings();
  await seedNavigation();
  await seedAnnouncement();
  await seedStaticPages();
  console.log("seed complete");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
