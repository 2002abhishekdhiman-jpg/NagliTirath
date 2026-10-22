"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { adminApi, ApiClientError } from "@/components/admin/api";

/** Restores a soft-deleted row via POST `<apiBase>/<id>/restore`. */
export function RestoreButton({ apiPath, label = "Restore" }: { apiPath: string; label?: string }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const onClick = async () => {
    setBusy(true);
    setError(null);
    try {
      await adminApi(apiPath, { method: "POST" });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Restore failed");
      setBusy(false);
      return;
    }
    setBusy(false);
  };

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={onClick}
        disabled={busy}
        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 px-3 py-1.5 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-50 disabled:opacity-55"
      >
        {busy ? (
          <span aria-hidden className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : (
          <RotateCcw className="size-3.5" aria-hidden />
        )}
        {label}
      </button>
      {error && (
        <span role="alert" className="text-[0.68rem] text-terracotta">
          {error}
        </span>
      )}
    </span>
  );
}
