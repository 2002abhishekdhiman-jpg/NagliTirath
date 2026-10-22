"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { adminApi, ApiClientError } from "@/components/admin/api";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/admin/delete-button";

const STATUSES = ["NEW", "READ", "REPLIED", "SPAM"] as const;

export function SubmissionActions({ id, currentStatus }: { id: string; currentStatus: string }) {
  const router = useRouter();
  const [status, setStatus] = React.useState(currentStatus);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const save = async (next: string) => {
    setStatus(next);
    setSaving(true);
    setError(null);
    try {
      await adminApi(`/api/v1/admin/contact-submissions/${id}`, {
        method: "PATCH",
        body: { status: next },
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not update the status");
      setStatus(currentStatus);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="flex items-center gap-2 text-sm text-brown">
        Status
        <select
          value={status}
          onChange={(e) => save(e.target.value)}
          disabled={saving}
          className="rounded-xl border border-gold/40 bg-white px-3 py-2 text-sm focus:border-saffron focus:outline-none"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <DeleteButton
        apiPath={`/api/v1/admin/contact-submissions/${id}`}
        label="Delete submission"
        confirmMessage="Permanently delete this submission?"
        redirectOnSuccess="/admin/contact-submissions"
      />
      {error && (
        <p role="alert" className="text-sm text-terracotta">
          {error}
        </p>
      )}
      {saving && <span className="text-xs text-taupe">Saving…</span>}
      <Button type="button" variant="ghost" size="sm" onClick={() => router.refresh()}>
        Refresh
      </Button>
    </div>
  );
}
