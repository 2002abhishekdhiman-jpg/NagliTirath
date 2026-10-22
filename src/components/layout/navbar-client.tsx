"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/layout/logo";
import { LangSwitcher } from "@/components/layout/lang-switcher";

export interface NavNode {
  label: string;
  href: string;
  children?: NavNode[];
}

interface NavbarClientProps {
  items: NavNode[];
}

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function NavbarClient({ items }: NavbarClientProps) {
  const pathname = usePathname() ?? "/";
  const [compact, setCompact] = React.useState(false);
  const [openDropdown, setOpenDropdown] = React.useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [expandedGroups, setExpandedGroups] = React.useState<Record<string, boolean>>({});
  const hamburgerRef = React.useRef<HTMLButtonElement>(null);
  const drawerRef = React.useRef<HTMLElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  // Sticky compact state (fixed height → no layout shift).
  React.useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Reset menus when the route changes (render-time adjustment, no effect).
  const [prevPath, setPrevPath] = React.useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    if (drawerOpen) setDrawerOpen(false);
    if (openDropdown) setOpenDropdown(null);
  }

  // Drawer: scroll lock, escape, focus management.
  React.useEffect(() => {
    if (!drawerOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const hamburger = hamburgerRef.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        return;
      }
      if (e.key === "Tab" && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      (previous ?? hamburger)?.focus?.();
    };
  }, [drawerOpen]);

  // Dropdown: click-outside + escape.
  React.useEffect(() => {
    if (!openDropdown) return;
    const onPointer = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenDropdown(null);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [openDropdown]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-all duration-300",
        compact
          ? "border-gold/30 bg-ivory/95 shadow-[0_8px_30px_-18px_rgba(56,39,31,0.45)] backdrop-blur-md"
          : "border-transparent bg-ivory"
      )}
    >
      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Logo />

        {/* Desktop navigation */}
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {items.map((item) =>
            item.children && item.children.length > 0 ? (
              <div key={item.href} ref={dropdownRef} className="relative">
                <button
                  type="button"
                  aria-expanded={openDropdown === item.href}
                  aria-haspopup="menu"
                  onClick={() => setOpenDropdown(openDropdown === item.href ? null : item.href)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setOpenDropdown(null);
                  }}
                  className={cn(
                    "flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                    isActive(pathname, item.href) || openDropdown === item.href
                      ? "text-terracotta"
                      : "text-brown-700 hover:text-terracotta"
                  )}
                >
                  {item.label}
                  <ChevronDown
                    className={cn(
                      "size-3.5 transition-transform duration-200",
                      openDropdown === item.href && "rotate-180"
                    )}
                    aria-hidden
                  />
                </button>
                <AnimatePresence>
                  {openDropdown === item.href && (
                    <motion.div
                      role="menu"
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute left-1/2 top-full z-50 mt-1 w-56 -translate-x-1/2 overflow-hidden rounded-2xl border border-gold/30 bg-white py-2 shadow-heritage"
                    >
                      <Link
                        href={item.href}
                        role="menuitem"
                        onClick={() => setOpenDropdown(null)}
                        className="block px-4 py-2.5 text-sm font-medium text-brown transition-colors hover:bg-cream"
                      >
                        {item.label} overview
                      </Link>
                      {item.children.map((child) => (
                        <Link
                          key={child.href}
                          href={child.href}
                          role="menuitem"
                          onClick={() => setOpenDropdown(null)}
                          className={cn(
                            "block px-4 py-2.5 text-sm transition-colors hover:bg-cream",
                            isActive(pathname, child.href) ? "text-terracotta" : "text-brown-700"
                          )}
                        >
                          {child.label}
                        </Link>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
                className={cn(
                  "relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                  isActive(pathname, item.href)
                    ? "text-terracotta"
                    : "text-brown-700 hover:text-terracotta"
                )}
              >
                {item.label}
                {isActive(pathname, item.href) && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-saffron"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
              </Link>
            )
          )}
        </nav>

        {/* Utilities */}
        <div className="flex items-center gap-2">
          <Link
            href="/search"
            aria-label="Search this site"
            className="rounded-full p-2 text-brown-700 transition-colors hover:bg-cream hover:text-terracotta"
          >
            <Search className="size-5" aria-hidden />
          </Link>
          <LangSwitcher className="hidden sm:flex" />
          <button
            ref={hamburgerRef}
            type="button"
            className="rounded-full p-2 text-brown transition-colors hover:bg-cream lg:hidden"
            aria-expanded={drawerOpen}
            aria-controls="mobile-drawer"
            aria-label={drawerOpen ? "Close menu" : "Open menu"}
            onClick={() => setDrawerOpen((v) => !v)}
          >
            {drawerOpen ? <X className="size-6" aria-hidden /> : <Menu className="size-6" aria-hidden />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-brown/50 backdrop-blur-sm"
              aria-hidden
              onClick={() => setDrawerOpen(false)}
            />
            <motion.aside
              id="mobile-drawer"
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-label="Site menu"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
              className="fixed inset-y-0 right-0 z-50 flex w-[88vw] max-w-sm flex-col border-l border-gold/30 bg-ivory shadow-heritage-lg"
            >
              <div className="flex items-center justify-between border-b border-gold/25 px-5 py-4">
                <Logo onClick={() => setDrawerOpen(false)} />
                <button
                  ref={closeRef}
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close menu"
                  className="rounded-full p-2 text-brown hover:bg-cream"
                >
                  <X className="size-6" aria-hidden />
                </button>
              </div>
              <nav
                aria-label="Mobile"
                className="flex-1 overflow-y-auto px-5 py-6"
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest("a")) setDrawerOpen(false);
                }}
              >
                <ul className="space-y-1">
                  {items.map((item) => {
                    const groupKey = `group:${item.href}`;
                    const hasChildren = Boolean(item.children?.length);
                    const expanded = expandedGroups[groupKey] ?? false;
                    return (
                      <li key={item.href} className="border-b border-gold/15 pb-1">
                        <div className="flex items-center justify-between">
                          <Link
                            href={item.href}
                            aria-current={isActive(pathname, item.href) ? "page" : undefined}
                            className={cn(
                              "flex-1 py-3 font-display text-lg",
                              isActive(pathname, item.href) ? "text-terracotta" : "text-brown"
                            )}
                          >
                            {item.label}
                          </Link>
                          {hasChildren && (
                            <button
                              type="button"
                              aria-expanded={expanded}
                              aria-label={`Toggle ${item.label} submenu`}
                              onClick={() => setExpandedGroups((s) => ({ ...s, [groupKey]: !expanded }))}
                              className="rounded-full p-2 text-taupe hover:bg-cream"
                            >
                              <ChevronDown
                                className={cn("size-4 transition-transform", expanded && "rotate-180")}
                                aria-hidden
                              />
                            </button>
                          )}
                        </div>
                        {hasChildren && (
                          <AnimatePresence initial={false}>
                            {expanded && (
                              <motion.ul
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                                className="overflow-hidden"
                              >
                                {item.children!.map((child) => (
                                  <li key={child.href}>
                                    <Link
                                      href={child.href}
                                      className={cn(
                                        "block py-2.5 pl-4 text-[0.95rem] text-brown-700",
                                        isActive(pathname, child.href) && "text-terracotta"
                                      )}
                                    >
                                      {child.label}
                                    </Link>
                                  </li>
                                ))}
                              </motion.ul>
                            )}
                          </AnimatePresence>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-6 flex items-center justify-between gap-3">
                  <LangSwitcher />
                  <Link
                    href="/search"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center gap-2 rounded-full border border-gold/50 px-4 py-2 text-sm text-brown hover:bg-cream"
                  >
                    <Search className="size-4" aria-hidden />
                    Search
                  </Link>
                </div>
              </nav>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}
