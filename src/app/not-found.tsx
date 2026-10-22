import Link from "next/link";
import { Compass, Home, Search as SearchIcon } from "lucide-react";

/** Global 404 page — reached for any unmatched route. */
export default function NotFound() {
  return (
    <main id="main-content" className="flex min-h-screen items-center justify-center bg-ivory px-5">
      <div className="max-w-lg text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full border border-gold/40 bg-cream">
          <Compass className="size-8 text-saffron" aria-hidden />
        </span>
        <p className="eyebrow mt-6">404 — page not found</p>
        <h1 className="mt-3 font-display text-4xl leading-tight text-brown">
          This path doesn&apos;t lead anywhere
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-taupe">
          The page may have moved, or the address may be mistyped. If you followed a link from the
          original website, the sitemap below lists every current page.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-saffron px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-terracotta"
          >
            <Home className="size-4" aria-hidden /> Back home
          </Link>
          <Link
            href="/search"
            className="inline-flex items-center gap-2 rounded-full border border-gold/60 px-6 py-3 text-sm font-medium text-brown transition-colors hover:bg-cream"
          >
            <SearchIcon className="size-4" aria-hidden /> Search the site
          </Link>
          <Link
            href="/sitemap"
            className="inline-flex items-center gap-2 rounded-full border border-gold/60 px-6 py-3 text-sm font-medium text-brown transition-colors hover:bg-cream"
          >
            View sitemap
          </Link>
        </div>
      </div>
    </main>
  );
}
