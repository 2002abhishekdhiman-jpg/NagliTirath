"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Hides its parent element and remembers the choice in sessionStorage.
 * Renders nothing (and occupies no space) after dismissal.
 */
export function DismissButton({
  storageKey,
  label,
  className,
  children,
}: {
  storageKey: string;
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    try {
      if (sessionStorage.getItem(storageKey) === "1") {
        const el = ref.current?.parentElement;
        if (el) el.style.display = "none";
      }
    } catch {
      // sessionStorage unavailable — dismissal simply won't persist.
    }
  }, [storageKey]);

  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      className={cn("shrink-0", className)}
      onClick={(e) => {
        const el = e.currentTarget.parentElement;
        if (el) el.style.display = "none";
        try {
          sessionStorage.setItem(storageKey, "1");
        } catch {
          /* ignore */
        }
      }}
    >
      {children}
    </button>
  );
}
