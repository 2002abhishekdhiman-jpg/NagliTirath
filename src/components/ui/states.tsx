import * as React from "react";
import { cn } from "@/lib/utils";

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={cn(
        "inline-block size-6 animate-spin rounded-full border-2 border-gold border-t-saffron",
        className
      )}
    />
  );
}

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-taupe">
      <Spinner />
      <p className="text-sm">{label}</p>
    </div>
  );
}

/** Skeleton placeholder block used by route-level loading.tsx files. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-sand/70", className)} aria-hidden />;
}

/**
 * Fallback for `<Suspense>` boundaries around URL-data-dependent page
 * content (Cache Components instant-shell pattern).
 */
export function PageContentSkeleton() {
  return (
    <div className="flex flex-col gap-6 py-10" aria-hidden>
      <Skeleton className="h-4 w-28 rounded-full" />
      <Skeleton className="h-10 w-72 max-w-full" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-56 rounded-3xl" />
        ))}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-gold/50 bg-cream/50 px-6 py-14 text-center",
        className
      )}
    >
      <span aria-hidden className="text-2xl text-gold">
        ◆
      </span>
      <h3 className="text-lg text-brown">{title}</h3>
      {description && <p className="max-w-md text-sm leading-relaxed text-taupe">{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description = "We could not load this content. Please try again.",
  retry,
  className,
}: {
  title?: string;
  description?: string;
  retry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-2xl border border-terracotta/30 bg-terracotta/5 px-6 py-14 text-center",
        className
      )}
    >
      <h3 className="text-lg text-brown">{title}</h3>
      <p className="max-w-md text-sm leading-relaxed text-taupe">{description}</p>
      {retry && (
        <button
          type="button"
          onClick={retry}
          className="mt-1 rounded-full border border-gold/60 px-5 py-2 text-sm text-brown transition-colors hover:bg-cream"
        >
          Try again
        </button>
      )}
    </div>
  );
}
