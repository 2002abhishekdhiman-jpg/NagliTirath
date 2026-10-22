import Link from "next/link";
import { X } from "lucide-react";
import { getActiveAnnouncement } from "@/lib/services/site.service";
import { cacheLife } from "next/cache";
import { DismissButton } from "@/components/layout/dismiss-button";

/**
 * Slim announcement bar above the navigation.
 * Visibility is admin-controlled (Announcements → active flag, optional
 * start/end window). Dismissal is remembered for the browser session.
 */
export async function AnnouncementBar() {
  "use cache";
  // Time-windowed announcement: cache scope lets the Prisma driver read the
  // clock during prerender, refreshed every minute via cacheLife.
  cacheLife("minutes");
  const announcement = await getActiveAnnouncement();
  if (!announcement) return null;

  return (
    <div className="relative z-40 bg-terracotta text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-3 px-4 py-2 text-center text-[0.8rem] sm:px-8">
        <p className="leading-snug">
          {announcement.message}
          {announcement.linkHref && (
            <>
              {" "}
              <Link
                href={announcement.linkHref}
                className="font-semibold underline decoration-gold decoration-2 underline-offset-2 hover:text-cream"
              >
                {announcement.linkLabel ?? "Learn more"}
              </Link>
            </>
          )}
        </p>
        <DismissButton
          storageKey={`nt-announcement-${announcement.id}`}
          label="Dismiss announcement"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
        >
          <X className="size-4" aria-hidden />
        </DismissButton>
      </div>
    </div>
  );
}
