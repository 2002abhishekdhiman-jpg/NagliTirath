"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, ArrowDown, Trash2, Upload, Loader2, ImageIcon } from "lucide-react";
import { adminApi, adminUpload, ApiClientError } from "@/components/admin/api";
import { Button } from "@/components/ui/button";

interface AlbumImage {
  id: string;
  caption: string | null;
  alt: string;
  sortOrder: number;
  mediaAsset: { key: string } | null;
}

interface ImageAsset {
  id: string;
  filename: string;
  key: string;
}

/**
 * Album image manager: attach existing library images, upload new ones,
 * reorder, edit captions/alt text and remove — all through the REST API.
 */
export function AlbumImages({ albumId, initialImages }: { albumId: string; initialImages: AlbumImage[] }) {
  const router = useRouter();
  const [images, setImages] = React.useState(initialImages);
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [assets, setAssets] = React.useState<ImageAsset[]>([]);
  const [loadingAssets, setLoadingAssets] = React.useState(false);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // Sync local state when the server refreshes the album's images
  // (render-time state adjustment — no effect needed).
  const [lastInitial, setLastInitial] = React.useState(initialImages);
  if (initialImages !== lastInitial) {
    setLastInitial(initialImages);
    setImages(initialImages);
  }

  const loadPicker = async () => {
    setPickerOpen((open) => !open);
    if (assets.length > 0 || loadingAssets) return;
    setLoadingAssets(true);
    try {
      const res = await fetch("/api/v1/admin/media?kind=IMAGE&pageSize=50", { credentials: "same-origin" });
      const json = (await res.json()) as { success: boolean; data?: ImageAsset[] };
      setAssets(json.data ?? []);
    } catch {
      setError("Could not load the media library.");
    } finally {
      setLoadingAssets(false);
    }
  };

  const attach = async (mediaAssetId: string) => {
    setBusy(`attach-${mediaAssetId}`);
    setError(null);
    try {
      await adminApi(`/api/v1/admin/gallery/${albumId}/images`, {
        method: "POST",
        body: { mediaAssetId, alt: "" },
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not add the image");
    } finally {
      setBusy(null);
    }
  };

  const uploadAndAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy("upload");
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const asset = await adminUpload<{ id: string }>("/api/v1/admin/media", formData);
      await adminApi(`/api/v1/admin/gallery/${albumId}/images`, {
        method: "POST",
        body: { mediaAssetId: asset.id, alt: "" },
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Upload failed");
    } finally {
      setBusy(null);
      e.target.value = "";
    }
  };

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    const a = next[index]!;
    const b = next[target]!;
    next[index] = { ...a, sortOrder: b.sortOrder };
    next[target] = { ...b, sortOrder: a.sortOrder };
    setImages(next.sort((x, y) => x.sortOrder - y.sortOrder));
    setBusy(a.id);
    try {
      await adminApi(`/api/v1/admin/gallery/images/${b.id}`, {
        method: "PATCH",
        body: { sortOrder: a.sortOrder },
      });
      await adminApi(`/api/v1/admin/gallery/images/${a.id}`, {
        method: "PATCH",
        body: { sortOrder: b.sortOrder },
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Reorder failed");
    } finally {
      setBusy(null);
    }
  };

  const updateMeta = async (image: AlbumImage, patch: { caption?: string | null; alt?: string }) => {
    setBusy(image.id);
    setError(null);
    try {
      await adminApi(`/api/v1/admin/gallery/images/${image.id}`, { method: "PATCH", body: patch });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Save failed");
    } finally {
      setBusy(null);
    }
  };

  const remove = async (image: AlbumImage) => {
    if (!window.confirm("Remove this image from the album?")) return;
    setBusy(image.id);
    setError(null);
    try {
      await adminApi(`/api/v1/admin/gallery/images/${image.id}`, { method: "DELETE" });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Remove failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="rounded-2xl border border-gold/30 bg-white p-6 shadow-heritage">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg text-brown">Album images ({images.length})</h2>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadPicker}
            className="rounded-full border border-gold/60 px-4 py-2 text-sm text-brown transition-colors hover:bg-cream"
          >
            Add from library
          </button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-saffron px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-terracotta">
            {busy === "upload" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />}
            Upload new
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              aria-label="Upload image to album"
              onChange={uploadAndAttach}
              disabled={busy === "upload"}
            />
          </label>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-terracotta/30 bg-terracotta/5 px-4 py-3 text-sm text-terracotta">
          {error}
        </p>
      )}

      {pickerOpen && (
        <div className="mb-5 rounded-xl border border-gold/30 bg-cream/50 p-4">
          {loadingAssets ? (
            <p className="text-sm text-taupe">Loading library images…</p>
          ) : assets.length === 0 ? (
            <p className="text-sm text-taupe">No images in the media library yet — upload one instead.</p>
          ) : (
            <div className="grid max-h-72 grid-cols-3 gap-3 overflow-y-auto sm:grid-cols-4 lg:grid-cols-6">
              {assets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => attach(asset.id)}
                  disabled={busy === `attach-${asset.id}`}
                  className="group flex flex-col items-center gap-1 rounded-lg border border-gold/30 bg-white p-1.5 text-left transition-colors hover:border-saffron disabled:opacity-55"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/v1/media/file/${asset.key}`} alt={asset.filename} loading="lazy" className="h-16 w-full rounded object-cover" />
                  <span className="w-full truncate text-[0.62rem] text-taupe">{asset.filename}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {images.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gold/50 px-6 py-10 text-center text-sm text-taupe">
          No images in this album yet.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-gold/15">
          {images.map((image, index) => (
            <li key={image.id} className="flex flex-wrap items-start gap-4 py-4">
              <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-cream">
                {image.mediaAsset ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/v1/media/file/${image.mediaAsset.key}`}
                    alt={image.alt || "Album image"}
                    loading="lazy"
                    className="size-12 object-cover"
                  />
                ) : (
                  <ImageIcon className="size-5 text-taupe" aria-hidden />
                )}
              </div>
              <div className="flex min-w-52 flex-1 flex-col gap-2 sm:flex-row">
                <label className="flex flex-1 flex-col gap-1 text-xs font-medium text-brown">
                  Caption
                  <input
                    defaultValue={image.caption ?? ""}
                    onBlur={(e) => {
                      const value = e.target.value.trim();
                      if (value !== (image.caption ?? "")) updateMeta(image, { caption: value || null });
                    }}
                    className="rounded-lg border border-gold/40 px-3 py-2 text-sm font-normal focus:border-saffron focus:outline-none"
                  />
                </label>
                <label className="flex flex-1 flex-col gap-1 text-xs font-medium text-brown">
                  Alt text
                  <input
                    defaultValue={image.alt}
                    onBlur={(e) => {
                      const value = e.target.value.trim();
                      if (value !== image.alt) updateMeta(image, { alt: value });
                    }}
                    className="rounded-lg border border-gold/40 px-3 py-2 text-sm font-normal focus:border-saffron focus:outline-none"
                  />
                </label>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={index === 0 || busy === image.id}
                  aria-label="Move image up"
                  className="rounded-full border border-gold/50 p-2 text-brown transition-colors hover:bg-cream disabled:opacity-40"
                >
                  <ArrowUp className="size-3.5" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === images.length - 1 || busy === image.id}
                  aria-label="Move image down"
                  className="rounded-full border border-gold/50 p-2 text-brown transition-colors hover:bg-cream disabled:opacity-40"
                >
                  <ArrowDown className="size-3.5" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => remove(image)}
                  disabled={busy === image.id}
                  aria-label="Remove image from album"
                  className="rounded-full border border-terracotta/40 p-2 text-terracotta transition-colors hover:bg-terracotta hover:text-white disabled:opacity-55"
                >
                  {busy === image.id ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden />
                  ) : (
                    <Trash2 className="size-3.5" aria-hidden />
                  )}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4">
        <Button type="button" variant="secondary" size="sm" onClick={() => router.refresh()}>
          Refresh list
        </Button>
      </div>
    </section>
  );
}
