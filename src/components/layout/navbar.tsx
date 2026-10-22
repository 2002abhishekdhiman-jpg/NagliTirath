import { Suspense } from "react";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { getNavigation } from "@/lib/services/site.service";
import { Logo } from "@/components/layout/logo";
import { NavbarClient, type NavNode } from "@/components/layout/navbar-client";

/**
 * Navbar (server): reads navigation from the database (admin-managed) and
 * hands a pure data tree to the client component. Falls back to the default
 * structure when navigation has not been configured yet.
 */

const DEFAULT_CHILDREN: Record<string, NavNode[]> = {
  Media: [
    { label: "Media Centre", href: "/media" },
    { label: "Audio", href: "/media/audio" },
    { label: "Video", href: "/media/video" },
    { label: "Gallery", href: "/gallery" },
  ],
};

const DEFAULT_ITEMS: NavNode[] = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "History", href: "/history" },
  { label: "Gurus", href: "/gurus" },
  { label: "Library", href: "/library" },
  { label: "Media", href: "/media", children: DEFAULT_CHILDREN["Media"] },
  { label: "Events", href: "/events" },
  { label: "Visit Us", href: "/visit" },
];

interface NavRow {
  label: string;
  href: string;
  parentLabel: string | null;
}

function buildNodes(rows: NavRow[]): NavNode[] {
  const tops = rows.filter((r) => !r.parentLabel);
  return tops.map((row) => {
    const children = rows.filter((r) => r.parentLabel === row.label);
    return {
      label: row.label,
      href: row.href,
      children: children.length
        ? children.map((c) => ({ label: c.label, href: c.href }))
        : DEFAULT_CHILDREN[row.label],
    };
  });
}

export async function Navbar() {
  "use cache";
  // DB reads happen during prerender; the Prisma driver reads the clock, which
  // is only allowed inside a "use cache" scope under cacheComponents.
  cacheLife("hours");
  let items: NavNode[] = DEFAULT_ITEMS;
  try {
    const rows = await getNavigation("HEADER");
    if (rows.length > 0) {
      const built = buildNodes(rows);
      if (built.length > 0) items = built;
    }
  } catch {
    // Database not ready — render defaults rather than crashing the shell.
  }
  return (
    <Suspense fallback={<NavbarFallback items={items} />}>
      <NavbarClient items={items} />
    </Suspense>
  );
}

/**
 * Prerender fallback: `NavbarClient` reads `usePathname()`, which cannot be
 * resolved for dynamic routes without `generateStaticParams`. This shell keeps
 * the header visible (same height, no active-link logic) until the client
 * component hydrates with the real pathname.
 */
function NavbarFallback({ items }: { items: NavNode[] }) {
  return (
    <header className="sticky top-0 z-40 border-b border-transparent bg-ivory">
      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-3.5 py-2 text-sm font-medium text-brown-700 transition-colors hover:text-terracotta"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href="/search"
            aria-label="Search this site"
            className="rounded-full p-2 text-brown-700 transition-colors hover:bg-cream hover:text-terracotta"
          >
            <SearchIcon />
          </Link>
        </div>
      </div>
    </header>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}
