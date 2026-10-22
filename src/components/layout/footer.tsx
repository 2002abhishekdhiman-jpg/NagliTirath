import Link from "next/link";
import { Mail, MapPin, ExternalLink } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { getNavigation, getPublicSettings, getVisitInfo, getCurrentYear } from "@/lib/services/site.service";
import { cacheLife } from "next/cache";
import { siteUrl } from "@/lib/utils";

/**
 * Premium dark-brown footer.
 *
 * Contact details, social accounts and the map link are rendered ONLY when
 * verified values exist in Website Settings — nothing is invented here.
 */

const EXPLORE_LINKS = [
  { label: "About Nangli Tirath", href: "/about" },
  { label: "History", href: "/history" },
  { label: "Gurus & Saints", href: "/gurus" },
  { label: "Teachings", href: "/teachings" },
  { label: "Ashrams", href: "/ashrams" },
  { label: "Articles", href: "/articles" },
];

const MEDIA_LINKS = [
  { label: "Digital Library", href: "/library" },
  { label: "Media Centre", href: "/media" },
  { label: "Audio", href: "/media/audio" },
  { label: "Video", href: "/media/video" },
  { label: "Gallery", href: "/gallery" },
  { label: "Events", href: "/events" },
];

interface SocialLinks {
  [key: string]: unknown;
}

function socialEntries(social: SocialLinks): Array<{ key: string; href: string; label: string }> {
  const out: Array<{ key: string; href: string; label: string }> = [];
  const map: Array<[string, RegExp, string]> = [
    ["instagram", /^https?:\/\/(www\.)?instagram\.com\//i, "Instagram"],
    ["facebook", /^https?:\/\/(www\.)?facebook\.com\//i, "Facebook"],
    ["youtube", /^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\//i, "YouTube"],
    ["twitter", /^https?:\/\/(www\.)?(twitter\.com|x\.com)\//i, "X"],
  ];
  for (const [key, pattern, label] of map) {
    const value = social[key];
    if (typeof value === "string" && pattern.test(value.trim())) {
      out.push({ key, href: value.trim(), label });
    }
  }
  return out;
}

export async function Footer() {
  "use cache";
  // Prerender-safe: DB reads + clock access must live in a cached scope.
  cacheLife("hours");
  const [footerNav, settings, visit, year] = await Promise.all([
    getNavigation("FOOTER").catch(() => []),
    getPublicSettings().catch((): Record<string, unknown> => ({})),
    getVisitInfo().catch(() => ({ address: "", mapUrl: "", directions: "", timings: "", guidelines: "" })),
    getCurrentYear(),
  ]);

  const siteName = String(settings["site.name"] ?? "Nangli Tirath");
  const description = String(
    settings["site.description"] ??
      "Official website of Nangli Tirath (Nangli Dham) — history, gurus, teachings, digital library, media and visitor information."
  );
  const contact = (settings["site.contact"] ?? {}) as Record<string, string>;
  const social = socialEntries((settings["site.social"] ?? {}) as SocialLinks);
  const contactEmail = typeof contact.email === "string" ? contact.email.trim() : "";

  const footerCustom = footerNav.filter((item) => {
    const inKnown = [...EXPLORE_LINKS, ...MEDIA_LINKS].some((l) => l.href === item.href);
    return !inKnown;
  });

  return (
    <footer className="on-dark relative overflow-hidden bg-brown text-cream">
      <div className="pointer-events-none absolute inset-0 pattern-arches opacity-[0.12]" aria-hidden />
      <div className="relative mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <Logo tone="ivory" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-cream/75">{description}</p>
            {social.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center gap-2">
                {social.map((s) => (
                  <a
                    key={s.key}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-gold/40 px-3 py-1.5 text-[0.7rem] font-semibold tracking-wide text-gold uppercase transition-colors hover:border-gold hover:bg-gold/15"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Explore */}
          <nav aria-label="Explore">
            <h3 className="font-display text-base text-gold">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {EXPLORE_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-cream/80 transition-colors hover:text-gold">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Library & Media */}
          <nav aria-label="Library and media">
            <h3 className="font-display text-base text-gold">Library &amp; Media</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {MEDIA_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-cream/80 transition-colors hover:text-gold">
                    {l.label}
                  </Link>
                </li>
              ))}
              {footerCustom.map((item) => (
                <li key={item.id}>
                  <Link href={item.href} className="text-cream/80 transition-colors hover:text-gold">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Visit & contact */}
          <div>
            <h3 className="font-display text-base text-gold">Visit &amp; Contact</h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <Link href="/visit" className="flex items-start gap-2 text-cream/80 transition-colors hover:text-gold">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                  <span>
                    Visitor information
                    {visit.address && <span className="mt-1 block text-cream/60">{visit.address}</span>}
                  </span>
                </Link>
              </li>
              {visit.mapUrl && (
                <li>
                  <a
                    href={visit.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-cream/80 transition-colors hover:text-gold"
                  >
                    <ExternalLink className="size-4 shrink-0 text-gold" aria-hidden />
                    Directions &amp; map
                  </a>
                </li>
              )}
              <li>
                <Link href="/contact" className="flex items-center gap-2 text-cream/80 transition-colors hover:text-gold">
                  <Mail className="size-4 shrink-0 text-gold" aria-hidden />
                  {contactEmail ? contactEmail : "Contact form"}
                </Link>
              </li>
              <li>
                <Link href="/events" className="text-cream/80 transition-colors hover:text-gold">
                  Upcoming events
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Legal bar */}
        <div className="mt-14 flex flex-col gap-4 border-t border-gold/25 pt-6 text-xs text-cream/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {siteName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/privacy-policy" className="transition-colors hover:text-gold">
              Privacy Policy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-gold">
              Terms of Use
            </Link>
            <Link href="/sitemap" className="transition-colors hover:text-gold">
              Sitemap
            </Link>
            <a
              href={`${siteUrl()}/sitemap.xml`}
              className="transition-colors hover:text-gold"
            >
              XML Sitemap
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
