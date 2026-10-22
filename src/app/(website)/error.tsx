"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

/**
 * Route error boundary: shows a friendly message + retry without leaking
 * stack traces to visitors (details are logged to the server console only).
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Server logs capture the full error; the browser gets the digest only.
    console.error("Public route error:", error.message, error.digest ?? "");
  }, [error]);

  return (
    <main id="main-content" className="flex min-h-[60vh] items-center justify-center bg-ivory px-5">
      <div className="max-w-md text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full border border-terracotta/30 bg-terracotta/5">
          <AlertTriangle className="size-7 text-terracotta" aria-hidden />
        </span>
        <h1 className="mt-6 font-display text-3xl text-brown">Something went wrong</h1>
        <p className="mt-3 text-sm leading-relaxed text-taupe">
          We couldn&apos;t load this page. The problem has been logged and we&apos;ll look into it.
          You can try again.
          {error.digest && (
            <span className="mt-2 block text-xs text-taupe/70">Reference: {error.digest}</span>
          )}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-saffron px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-terracotta"
        >
          <RotateCcw className="size-4" aria-hidden /> Try again
        </button>
      </div>
    </main>
  );
}
