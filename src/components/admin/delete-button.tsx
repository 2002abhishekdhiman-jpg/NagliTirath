"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { adminApi, ApiClientError } from "@/components/admin/api";

/**
 * Destructive action button: requires an explicit confirmation, calls the
 * DELETE endpoint and refreshes the current view. Errors surface inline.
 */
export function DeleteButton({
  apiPath,
  label = "Delete",
  confirmMessage = "Are you sure? This can usually be restored by an administrator.",
  redirectOnSuccess,
  className,
  children,
}: {
  apiPath: string;
  label?: string;
  confirmMessage?: string;
  redirectOnSuccess?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const onClick = async () => {
    if (!window.confirm(confirmMessage)) return;
    setBusy(true);
    setError(null);
    try {
      await adminApi(apiPath, { method: "DELETE" });
      if (redirectOnSuccess) {
        router.push(redirectOnSuccess);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Delete failed");
      setBusy(false);
      return;
    }
    setBusy(false);
  };

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={onClick}
        disabled={busy}
        className={
          className ??
          "inline-flex items-center gap-1.5 rounded-full border border-terracotta/40 px-3 py-1.5 text-xs font-medium text-terracotta transition-colors hover:bg-terracotta hover:text-white disabled:opacity-55"
        }
      >
        {busy ? (
          <span aria-hidden className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : (
          <Trash2 className="size-3.5" aria-hidden />
        )}
        {children ?? label}
      </button>
      {error && (
        <span role="alert" className="max-w-56 text-right text-[0.68rem] text-terracotta">
          {error}
        </span>
      )}
    </span>
  );
}
