import type { Metadata } from "next";
import Link from "next/link";
import {
  FileText,
  Users,
  BookOpen,
  CalendarDays,
  Image as ImageIcon,
  Music,
  Video as VideoIcon,
  Landmark,
  ScrollText,
  Mail,
  Sparkles,
  Activity,
} from "lucide-react";
import { requirePermission } from "@/lib/auth/context";
import { getDashboardMetrics } from "@/lib/services/dashboard.service";
import { formatDate, formatDateTime } from "@/lib/utils";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Dashboard" };

interface MetricCard {
  label: string;
  value: number;
  href: string;
  icon: React.ReactNode;
  tone?: "saffron" | "gold" | "green";
}

export default async function AdminDashboardPage() {
  await requirePermission("dashboard.read");
  const [metrics, ashramCount] = await Promise.all([
    getDashboardMetrics(),
    countAshrams(),
  ]);

  const cards: MetricCard[] = [
    { label: "Published pages", value: metrics.pagesPublished, href: "/admin/pages?status=PUBLISHED", icon: <FileText className="size-5" /> },
    { label: "Draft pages", value: metrics.pagesDraft, href: "/admin/pages?status=DRAFT", icon: <ScrollText className="size-5" />, tone: "saffron" },
    { label: "Articles", value: metrics.articlesTotal, href: "/admin/articles", icon: <FileText className="size-5" /> },
    { label: "Guru profiles", value: metrics.gurusTotal, href: "/admin/gurus", icon: <Sparkles className="size-5" /> },
    { label: "Library books", value: metrics.booksTotal, href: "/admin/books", icon: <BookOpen className="size-5" /> },
    { label: "Audio tracks", value: metrics.audioTotal, href: "/admin/audio", icon: <Music className="size-5" /> },
    { label: "Videos", value: metrics.videoTotal, href: "/admin/video", icon: <VideoIcon className="size-5" /> },
    { label: "Gallery albums", value: metrics.galleryAlbums, href: "/admin/gallery", icon: <ImageIcon className="size-5" /> },
    { label: "Upcoming events", value: metrics.upcomingEvents, href: "/admin/events", icon: <CalendarDays className="size-5" />, tone: "green" },
    { label: "Past events", value: metrics.pastEvents, href: "/admin/events?status=PUBLISHED", icon: <CalendarDays className="size-5" /> },
    { label: "Media files", value: metrics.mediaItems, href: "/admin/media", icon: <ImageIcon className="size-5" /> },
    { label: "New enquiries", value: metrics.contactNew, href: "/admin/contact-submissions?status=NEW", icon: <Mail className="size-5" />, tone: "saffron" },
    { label: "Active users", value: metrics.usersActive, href: "/admin/users", icon: <Users className="size-5" /> },
    { label: "Ashrams", value: ashramCount, href: "/admin/ashrams", icon: <Landmark className="size-5" /> },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-3xl text-brown">Dashboard</h1>
        <p className="mt-1 text-sm text-taupe">
          Live content metrics — every number below is computed from the database.
        </p>
      </div>

      <section aria-label="Content metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="group rounded-2xl border border-gold/30 bg-white p-5 shadow-heritage transition-all hover:-translate-y-0.5 hover:border-gold/70 hover:shadow-heritage-lg"
          >
            <span
              className={
                card.tone === "saffron"
                  ? "inline-flex rounded-full bg-terracotta/10 p-2.5 text-terracotta"
                  : card.tone === "green"
                    ? "inline-flex rounded-full bg-emerald-50 p-2.5 text-emerald-700"
                    : "inline-flex rounded-full bg-gold/15 p-2.5 text-[#7a5a24]"
              }
            >
              {card.icon}
            </span>
            <span className="mt-3 block font-display text-3xl text-brown">{card.value}</span>
            <span className="mt-0.5 block text-sm text-taupe transition-colors group-hover:text-terracotta">
              {card.label}
            </span>
          </Link>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-gold/30 bg-white p-6 shadow-heritage">
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg text-brown">
            <Activity className="size-4 text-gold" aria-hidden />
            Recent content changes
          </h2>
          {metrics.recentContent.length === 0 ? (
            <p className="text-sm text-taupe">No content yet — create your first page or article.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-gold/15">
              {metrics.recentContent.map((item) => (
                <li key={`${item.kind}-${item.id}`} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-brown">{item.title}</span>
                    <span className="block text-xs text-taupe">
                      {item.kind} · /{item.slug} · {item.status}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-taupe">{formatDate(item.updatedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-gold/30 bg-white p-6 shadow-heritage">
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg text-brown">
            <ScrollText className="size-4 text-gold" aria-hidden />
            Latest audit activity
          </h2>
          {metrics.recentAudit.length === 0 ? (
            <p className="text-sm text-taupe">No administrative actions recorded yet.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-gold/15">
              {metrics.recentAudit.map((log) => (
                <li key={log.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-brown">{log.action}</span>
                    <span className="block truncate text-xs text-taupe">
                      {log.actorEmail ?? "system"} · {log.resourceType}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-taupe">{formatDateTime(log.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/audit-logs" className="mt-4 inline-block text-sm font-medium text-terracotta hover:underline">
            View all audit logs →
          </Link>
        </section>
      </div>

      {metrics.draftsAwaitingReview > 0 && (
        <p className="rounded-2xl border border-gold/30 bg-cream/60 px-5 py-4 text-sm text-brown-700">
          <strong>{metrics.draftsAwaitingReview}</strong> draft item{metrics.draftsAwaitingReview === 1 ? "" : "s"}{" "}
          awaiting review across pages, articles, teachings and books.
        </p>
      )}
    </div>
  );
}

async function countAshrams(): Promise<number> {
  const { prisma } = await import("@/lib/prisma");
  return prisma.ashram.count({ where: { deletedAt: null } });
}
