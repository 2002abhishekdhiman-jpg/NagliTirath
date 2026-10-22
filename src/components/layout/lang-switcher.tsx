"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages } from "lucide-react";
import { cn } from "@/lib/utils";

const LOCALES: Array<{ code: "en" | "hi"; label: string; htmlLang: string }> = [
  { code: "en", label: "English", htmlLang: "en" },
  { code: "hi", label: "हिन्दी", htmlLang: "hi" },
];

/**
 * Language switcher: default locale is served at the bare path (/about),
 * Hindi mirror under /hi/... — switching keeps the same route. Pages without
 * a verified translation return 404 on the /hi side (never faked).
 */
export function LangSwitcher({ className }: { className?: string }) {
  const pathname = usePathname() ?? "/";
  const isHi = pathname === "/hi" || pathname.startsWith("/hi/");

  const target = (code: "en" | "hi") => {
    if (code === "en") {
      if (pathname === "/hi") return "/";
      if (pathname.startsWith("/hi/")) return pathname.slice(3);
      return pathname;
    }
    if (isHi) return pathname;
    return pathname === "/" ? "/hi" : `/hi${pathname}`;
  };

  return (
    <div
      className={cn("flex items-center gap-1 rounded-full border border-gold/40 p-0.5", className)}
      role="group"
      aria-label="Language"
    >
      <Languages className="mx-1.5 size-3.5 text-taupe" aria-hidden />
      {LOCALES.map((locale) => {
        const active = locale.code === "hi" ? isHi : !isHi;
        return (
          <Link
            key={locale.code}
            href={target(locale.code)}
            hrefLang={locale.htmlLang}
            lang={locale.htmlLang}
            aria-current={active ? "true" : undefined}
            className={cn(
              "rounded-full px-2.5 py-1 text-[0.7rem] font-semibold transition-colors",
              active ? "bg-brown text-ivory" : "text-taupe hover:text-brown"
            )}
          >
            {locale.code === "hi" ? "हिं" : "EN"}
          </Link>
        );
      })}
    </div>
  );
}
