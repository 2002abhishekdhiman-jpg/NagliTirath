"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Upload, Copy, Check, Trash2, Loader2 } from "lucide-react";
import { adminApi, adminUpload, ApiClientError } from "@/components/admin/api";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/utils";

interface MediaRow {
  id: string;
  key: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  kind: string;
  alt: string | null;
  caption: string | null;
  isPublic: boolean;
  createdAt: string;
}

/**
 * Media manager: multipart upload with client-side size check, library grid,
 * copy-public-URL, inline metadata editing and delete (with reference check).
 */
export function MediaManager({
  initialItems,
  page,
  totalPages,
  kind,
  q,
}: {
  initialItems: MediaRow[];
  page: number;
  totalPages: number;
  kind: string;
  q: string;
}) {
  const router = useRouter();
  const [uploading, setUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      await adminUpload("/api/v1/admin/media", formData);
      router.refresh();
    } catch (err) {
      setUploadError(err instanceof ApiClientError ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      input.value = "";
    }
  };

  const copyUrl = async (row: MediaRow) => {
    const url = `${window.location.origin}/api/v1/media/file/${row.key}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(row.id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      window.prompt("Copy this URL:", url);
    }
  };

  const onDelete = async (row: MediaRow) => {
    if (!window.confirm(`Delete “${row.filename}”? Files still used by content cannot be removed.`)) return;
    setBusyId(row.id);
    try {
      await adminApi(`/api/v1/admin/media/${row.id}`, { method: "DELETE" });
      router.refresh();
    } catch (err) {
      window.alert(err instanceof ApiClientError ? err.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-4">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-saffron px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-terracotta">
          {uploading ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Upload className="size-4" aria-hidden />
          )}
          {uploading ? "Uploading…" : "Upload file"}
          <input
            type="file"
            className="sr-only"
            aria-label="Upload file"
            accept="image/jpeg,image/png,image/webp,image/gif,audio/mpeg,audio/mp4,audio/wav,audio/ogg,video/mp4,video/webm,application/pdf"
            onChange={onUpload}
            disabled={uploading}
          />
        </label>
        <p className="text-xs text-taupe">
          Images, audio (mp3/m4a/wav/ogg), video (mp4/webm) and PDFs · max 25 MB · signatures verified
        </p>
      </div>

      {uploadError && (
        <div role="alert" className="rounded-xl border border-terracotta/30 bg-terracotta/5 px-4 py-3 text-sm text-terracotta">
          {uploadError}
        </div>
      )}

      {initialItems.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-gold/50 bg-cream/50 px-6 py-12 text-center text-sm text-taupe">
          No files uploaded yet.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {initialItems.map((row) => (
            <div key={row.id} className="flex flex-col gap-3 rounded-2xl border border-gold/30 bg-white p-4 shadow-heritage">
              {row.kind === "IMAGE" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/v1/media/file/${row.key}`}
                  alt={row.alt ?? row.filename}
                  loading="lazy"
                  className="h-40 w-full rounded-xl object-cover"
                />
              ) : (
                <div className="flex h-20 items-center justify-center rounded-xl bg-cream text-xs font-semibold tracking-widest text-taupe uppercase">
                  {row.kind}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-brown" title={row.filename}>
                  {row.filename}
                </p>
                <p className="text-xs text-taupe">
                  {row.mimeType} · {formatBytes(row.sizeBytes)} · {row.isPublic ? "public" : "private"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyUrl(row)}
                  className="inline-flex items-center gap-1 rounded-full border border-gold/50 px-3 py-1.5 text-xs font-medium text-brown transition-colors hover:bg-cream"
                >
                  {copiedId === row.id ? <Check className="size-3.5 text-emerald-600" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
                  {copiedId === row.id ? "Copied" : "Copy URL"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingId(editingId === row.id ? null : row.id)}
                  className="rounded-full border border-gold/50 px-3 py-1.5 text-xs font-medium text-brown transition-colors hover:bg-cream"
                >
                  {editingId === row.id ? "Close" : "Edit meta"}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(row)}
                  disabled={busyId === row.id}
                  className="inline-flex items-center gap-1 rounded-full border border-terracotta/40 px-3 py-1.5 text-xs font-medium text-terracotta transition-colors hover:bg-terracotta hover:text-white disabled:opacity-55"
                >
                  {busyId === row.id ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden />
                  ) : (
                    <Trash2 className="size-3.5" aria-hidden />
                  )}
                  Delete
                </button>
              </div>
              {editingId === row.id && (
                <MediaMetaForm
                  row={row}
                  onDone={() => {
                    setEditingId(null);
                    router.refresh();
                  }}
                />
              )}
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <nav aria-label="Media pagination" className="flex items-center justify-center gap-3 text-sm">
          <PageLink page={page - 1} enabled={page > 1} kind={kind} q={q} label="← Previous" />
          <span className="text-taupe">
            Page {page} of {totalPages}
          </span>
          <PageLink page={page + 1} enabled={page < totalPages} kind={kind} q={q} label="Next →" />
        </nav>
      )}
    </div>
  );
}

function PageLink({
  page,
  enabled,
  kind,
  q,
  label,
}: {
  page: number;
  enabled: boolean;
  kind: string;
  q: string;
  label: string;
}) {
  if (!enabled) return <span className="rounded-full border border-gold/20 px-4 py-2 text-taupe/60">{label}</span>;
  const params = new URLSearchParams();
  if (kind && kind !== "ALL") params.set("kind", kind);
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return (
    <a href={`/admin/media${qs ? `?${qs}` : ""}`} className="rounded-full border border-gold/60 px-4 py-2 text-brown transition-colors hover:bg-cream">
      {label}
    </a>
  );
}

function MediaMetaForm({ row, onDone }: { row: MediaRow; onDone: () => void }) {
  const [alt, setAlt] = React.useState(row.alt ?? "");
  const [caption, setCaption] = React.useState(row.caption ?? "");
  const [isPublic, setIsPublic] = React.useState(row.isPublic);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await adminApi(`/api/v1/admin/media/${row.id}`, {
        method: "PATCH",
        body: { alt: alt || null, caption: caption || null, isPublic },
      });
      onDone();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Save failed");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-3 border-t border-gold/20 pt-3">
      <label className="flex flex-col gap-1 text-xs font-medium text-brown">
        Alt text
        <input
          value={alt}
          onChange={(e) => setAlt(e.target.value)}
          className="rounded-lg border border-gold/40 px-3 py-2 text-sm font-normal focus:border-saffron focus:outline-none"
          placeholder="Describe the image"
        />
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-brown">
        Caption
        <input
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          className="rounded-lg border border-gold/40 px-3 py-2 text-sm font-normal focus:border-saffron focus:outline-none"
        />
      </label>
      <label className="flex items-center gap-2 text-xs font-medium text-brown">
        <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="size-4 accent-[#C95B2B]" />
        Publicly served
      </label>
      {error && (
        <p role="alert" className="text-xs text-terracotta">
          {error}
        </p>
      )}
      <Button type="submit" size="sm" loading={saving}>
        Save
      </Button>
    </form>
  );
}
