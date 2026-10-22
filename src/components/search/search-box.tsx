"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, Loader2, FileText, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface Suggestion {
  type: string;
  title: string;
  href: string;
}

const TYPE_LABELS: Record<string, string> = {
  pages: "Page",
  articles: "Article",
  gurus: "Guru",
  ashrams: "Ashram",
  teachings: "Teaching",
  books: "Library",
  events: "Event",
  audio: "Audio",
  video: "Video",
};

/**
 * Search box with debounced suggestions (300 ms), keyboard navigation
 * (↑/↓/Enter/Escape) and full-screen fallback to /search results page.
 */
export function SearchBox({
  initialQuery = "",
  autoFocus = false,
  large = false,
}: {
  initialQuery?: string;
  autoFocus?: boolean;
  large?: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState(initialQuery);
  const [suggestions, setSuggestions] = React.useState<Suggestion[]>([]);
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [highlight, setHighlight] = React.useState(-1);
  const boxRef = React.useRef<HTMLDivElement>(null);

  // Debounced suggestions. All state updates live inside timer callbacks
  // (never synchronously in the effect body).
  React.useEffect(() => {
    const term = query.trim();
    const controller = new AbortController();
    if (term.length < 2) {
      const clearTimer = window.setTimeout(() => {
        setSuggestions([]);
        setOpen(false);
        setLoading(false);
      }, 0);
      return () => {
        window.clearTimeout(clearTimer);
        controller.abort();
      };
    }
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/v1/search/suggest?q=${encodeURIComponent(term)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("suggest failed");
        const json = (await res.json()) as { success: boolean; data?: Suggestion[] };
        setSuggestions(json.data ?? []);
        setOpen(true);
        setHighlight(-1);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          // Suggestions are optional — silently degrade to full search.
          setSuggestions([]);
        }
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // Close on outside click.
  React.useEffect(() => {
    const onPointer = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, []);

  const go = (path: string) => {
    setOpen(false);
    router.push(path);
  };

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const term = query.trim();
    if (!term) return;
    if (highlight >= 0 && suggestions[highlight]) {
      go(suggestions[highlight].href);
      return;
    }
    go(`/search?q=${encodeURIComponent(term)}`);
  };

  return (
    <div ref={boxRef} className="relative w-full">
      <form onSubmit={submit} role="search" className="relative">
        <label htmlFor="site-search" className="sr-only">
          Search this website
        </label>
        <Search
          className={cn(
            "absolute top-1/2 left-4 -translate-y-1/2 text-taupe",
            large ? "size-5" : "size-4"
          )}
          aria-hidden
        />
        <input
          id="site-search"
          type="search"
          value={query}
          autoFocus={autoFocus}
          autoComplete="off"
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setHighlight((h) => Math.min(h + 1, suggestions.length - 1));
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setHighlight((h) => Math.max(h - 1, -1));
            }
          }}
          placeholder="Search history, gurus, teachings, books…"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls="search-suggestions"
          role="combobox"
          className={cn(
            "w-full rounded-full border border-gold/45 bg-white text-brown placeholder:text-taupe/70 focus:border-saffron focus:outline-none",
            large
              ? "py-4 pr-12 pl-12 text-base shadow-heritage sm:text-lg"
              : "py-3 pr-10 pl-11 text-sm"
          )}
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSuggestions([]);
              setOpen(false);
            }}
            aria-label="Clear search"
            className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1.5 text-taupe hover:bg-cream hover:text-brown"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
        {loading && (
          <span className="absolute top-1/2 right-3 -translate-y-1/2" aria-hidden>
            <Loader2 className="size-4 animate-spin text-taupe" />
          </span>
        )}
      </form>

      {open && suggestions.length > 0 && (
        <ul
          id="search-suggestions"
          role="listbox"
          className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-gold/30 bg-white py-1.5 shadow-heritage-lg"
        >
          {suggestions.map((s, i) => (
            <li key={`${s.href}-${i}`} role="option" aria-selected={highlight === i}>
              <button
                type="button"
                onMouseEnter={() => setHighlight(i)}
                onClick={() => go(s.href)}
                className={cn(
                  "flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors",
                  highlight === i ? "bg-cream" : "hover:bg-cream/60"
                )}
              >
                <FileText className="size-4 shrink-0 text-gold" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-brown">{s.title}</span>
                </span>
                <span className="shrink-0 rounded-full bg-sand/70 px-2 py-0.5 text-[0.6rem] font-semibold tracking-wide text-taupe uppercase">
                  {TYPE_LABELS[s.type] ?? s.type}
                </span>
              </button>
            </li>
          ))}
          <li className="border-t border-gold/20 px-4 pt-1.5">
            <button
              type="button"
              onClick={() => submit()}
              className="w-full py-1.5 text-left text-xs font-medium text-terracotta hover:underline"
            >
              See all results for “{query.trim()}” →
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
