import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/content/page-header";
import { Container, Section } from "@/components/ui/section";
import { ScrollReveal } from "@/components/animations/gsap";
import { listPublishedPages } from "@/lib/services/page.service";
import { listPublishedArticles } from "@/lib/services/article.service";
import { listPublishedGurus } from "@/lib/services/guru.service";
import { listPublishedAshrams } from "@/lib/services/ashram.service";
import { listPublishedTeachings } from "@/lib/services/teaching.service";
import { listPublishedBooks } from "@/lib/services/book.service";
import { listUpcomingEvents } from "@/lib/services/event.service";
import { listPublishedAlbums } from "@/lib/services/media-content.service";

export const metadata: Metadata = {
  title: "Sitemap",
  description: "A complete directory of every section of the Nangli Tirath website.",
  alternates: { canonical: "/sitemap" },
};

const CORE: Array<{ href: string; label: string; note?: string }> = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Nangli Tirath" },
  { href: "/history", label: "History" },
  { href: "/gurus", label: "Gurus & Saints" },
  { href: "/ashrams", label: "Ashrams" },
  { href: "/teachings", label: "Teachings" },
  { href: "/events", label: "Events & Programs" },
  { href: "/library", label: "Digital Library" },
  { href: "/articles", label: "Articles" },
  { href: "/media", label: "Media Centre" },
  { href: "/media/audio", label: "Audio" },
  { href: "/media/video", label: "Video" },
  { href: "/gallery", label: "Gallery" },
  { href: "/visit", label: "Plan Your Visit" },
  { href: "/contact", label: "Contact" },
  { href: "/search", label: "Search" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Use" },
];

export default async function SitemapPage() {
  const [pages, articles, gurus, ashrams, teachings, books, events, albums] =
    await Promise.all([
      listPublishedPages(),
      listPublishedArticles({ page: 1, pageSize: 100 }),
      listPublishedGurus(),
      listPublishedAshrams(),
      listPublishedTeachings({ page: 1, pageSize: 100 }),
      listPublishedBooks({ page: 1, pageSize: 100, sort: "title" }),
      listUpcomingEvents(100),
      listPublishedAlbums(),
    ]);

  const groups: Array<{ title: string; links: Array<{ href: string; label: string }> }> = [
    {
      title: "Main",
      links: CORE.map((c) => ({ href: c.href, label: c.label })),
    },
    {
      title: "Gurus & Saints",
      links: gurus.map((g) => ({ href: `/gurus/${g.slug}`, label: g.name })),
    },
    {
      title: "Teachings",
      links: teachings.items.map((t) => ({ href: `/teachings/${t.slug}`, label: t.title })),
    },
    {
      title: "Articles",
      links: articles.items.map((a) => ({ href: `/articles/${a.slug}`, label: a.title })),
    },
    {
      title: "Library",
      links: books.items.map((b) => ({ href: `/library/books/${b.slug}`, label: b.title })),
    },
    {
      title: "Ashrams",
      links: ashrams.map((a) => ({ href: `/ashrams/${a.slug}`, label: a.name })),
    },
    {
      title: "Events",
      links: events.map((e) => ({ href: `/events/${e.slug}`, label: e.title })),
    },
    {
      title: "Gallery albums",
      links: albums.map((a) => ({ href: `/gallery/${a.slug}`, label: a.title })),
    },
    {
      title: "Pages",
      links: pages
        .filter((p) => !["about", "history", "visit", "privacy-policy", "terms"].includes(p.slug))
        .map((p) => ({ href: `/${p.slug}`, label: p.title })),
    },
  ].filter((group) => group.links.length > 0);

  return (
    <>
      <PageHeader
        eyebrow="Directory"
        title={
          <>
            Sitemap of <span className="text-saffron italic">Nangli Tirath</span>
          </>
        }
        intro="Every published section and piece of content in one place. Looking for a machine-readable version? The XML sitemap lives at /sitemap.xml."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Sitemap" }]}
      />

      <Section aria-label="Site directory">
        <Container>
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((group, i) => (
              <ScrollReveal key={group.title} y={24} delay={Math.min(i * 0.05, 0.3)}>
                <nav aria-label={group.title}>
                  <h2 className="font-display text-xl text-brown">
                    {group.title}{" "}
                    <span className="text-sm font-normal text-taupe">({group.links.length})</span>
                  </h2>
                  <ul className="mt-4 space-y-2.5">
                    {group.links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          className="group inline-flex items-start gap-1.5 text-sm text-brown-700 transition-colors hover:text-terracotta"
                        >
                          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-gold transition-colors group-hover:bg-saffron" />
                          <span>{link.label}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              </ScrollReveal>
            ))}
          </div>
        </Container>
      </Section>
    </>
  );
}
