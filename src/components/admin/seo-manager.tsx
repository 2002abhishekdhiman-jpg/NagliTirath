"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { adminApi, ApiClientError } from "@/components/admin/api";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Select } from "@/components/ui/field";

interface RedirectRow {
  id: string;
  fromPath: string;
  toPath: string;
  statusCode: number;
  hitCount: number;
}

export interface SeoDefaults {
  titleSuffix: string;
  description: string;
}

/**
 * SEO panel: database-driven redirects (served by proxy.ts) and the global
 * SEO title-suffix / meta-description defaults.
 */
export function SeoManager({
  initialRedirects,
  seoDefaults,
}: {
  initialRedirects: RedirectRow[];
  seoDefaults: SeoDefaults;
}) {
  const router = useRouter();
  const [redirects, setRedirects] = React.useState(initialRedirects);
  const [fromPath, setFromPath] = React.useState("");
  const [toPath, setToPath] = React.useState("");
  const [statusCode, setStatusCode] = React.useState("301");
  const [savingRedirect, setSavingRedirect] = React.useState(false);
  const [redirectError, setRedirectError] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");

  const [suffix, setSuffix] = React.useState(seoDefaults.titleSuffix);
  const [description, setDescription] = React.useState(seoDefaults.description);
  const [savingSeo, setSavingSeo] = React.useState(false);
  const [seoStatus, setSeoStatus] = React.useState<string | null>(null);

  const addRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRedirect(true);
    setRedirectError(null);
    try {
      const row = await adminApi<RedirectRow>("/api/v1/admin/redirects", {
        method: "POST",
        body: { fromPath, toPath, statusCode: Number(statusCode) },
      });
      setRedirects((prev) => [row, ...prev.filter((r) => r.fromPath !== row.fromPath)]);
      setFromPath("");
      setToPath("");
      router.refresh();
    } catch (err) {
      setRedirectError(err instanceof ApiClientError ? err.message : "Could not save the redirect");
    } finally {
      setSavingRedirect(false);
    }
  };

  const removeRedirect = async (row: RedirectRow) => {
    if (!window.confirm(`Delete the redirect ${row.fromPath} → ${row.toPath}?`)) return;
    try {
      await adminApi(`/api/v1/admin/redirects/${row.id}`, { method: "DELETE" });
      setRedirects((prev) => prev.filter((r) => r.id !== row.id));
    } catch (err) {
      window.alert(err instanceof ApiClientError ? err.message : "Delete failed");
    }
  };

  const saveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSeo(true);
    setSeoStatus(null);
    try {
      await adminApi("/api/v1/admin/settings", {
        method: "PUT",
        body: {
          settings: [{ key: "seo.defaults", value: { titleSuffix: suffix, description } }],
        },
      });
      setSeoStatus("saved");
    } catch (err) {
      setSeoStatus(err instanceof ApiClientError ? err.message : "Save failed");
    } finally {
      setSavingSeo(false);
    }
  };

  const filtered = redirects.filter(
    (r) =>
      !query.trim() ||
      r.fromPath.toLowerCase().includes(query.toLowerCase()) ||
      r.toPath.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-2xl border border-gold/30 bg-white p-6 shadow-heritage">
        <h2 className="font-display text-lg text-brown">SEO defaults</h2>
        <p className="mt-1 mb-4 text-sm text-taupe">
          Applied when a page or article does not define its own SEO metadata.
        </p>
        <form onSubmit={saveSeo} className="flex max-w-xl flex-col gap-4">
          <Input
            label="Title suffix"
            value={suffix}
            onChange={(e) => setSuffix(e.target.value)}
            hint='e.g. " | Nangli Tirath"'
          />
          <Textarea
            label="Default meta description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="flex items-center gap-3">
            <Button type="submit" loading={savingSeo} size="sm">
              Save SEO defaults
            </Button>
            {seoStatus === "saved" && <span className="text-xs text-emerald-700">Saved.</span>}
            {seoStatus && seoStatus !== "saved" && (
              <span role="alert" className="text-xs text-terracotta">
                {seoStatus}
              </span>
            )}
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-gold/30 bg-white p-6 shadow-heritage">
        <h2 className="font-display text-lg text-brown">URL redirects</h2>
        <p className="mt-1 mb-4 text-sm text-taupe">
          Database-driven 301/302 redirects applied by the proxy — used to preserve SEO for migrated
          pages from the original website.
        </p>

        <form onSubmit={addRedirect} className="mb-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto]">
          <Input
            label="From path"
            placeholder="/old-page"
            value={fromPath}
            required
            onChange={(e) => setFromPath(e.target.value)}
          />
          <Input
            label="To path"
            placeholder="/new-page"
            value={toPath}
            required
            onChange={(e) => setToPath(e.target.value)}
          />
          <Select label="Code" value={statusCode} onChange={(e) => setStatusCode(e.target.value)} className="w-28">
            <option value="301">301</option>
            <option value="302">302</option>
            <option value="307">307</option>
            <option value="308">308</option>
          </Select>
          <div className="flex items-end">
            <Button type="submit" loading={savingRedirect} size="sm">
              <Plus className="size-4" aria-hidden />
              Add
            </Button>
          </div>
        </form>

        {redirectError && (
          <p role="alert" className="mb-4 rounded-xl border border-terracotta/30 bg-terracotta/5 px-4 py-3 text-sm text-terracotta">
            {redirectError}
          </p>
        )}

        <div className="mb-4 max-w-sm">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter redirects…"
            aria-label="Filter redirects"
            className="w-full rounded-full border border-gold/40 px-4 py-2 text-sm focus:border-saffron focus:outline-none"
          />
        </div>

        {filtered.length === 0 ? (
          <p className="rounded-xl border border-dashed border-gold/50 px-6 py-8 text-center text-sm text-taupe">
            No redirects configured.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-gold/15">
            {filtered.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="min-w-0 font-mono text-sm text-brown-700">
                  <span className="text-terracotta">{row.statusCode}</span> {row.fromPath} → {row.toPath}
                  <span className="ml-2 text-xs text-taupe">({row.hitCount} hits)</span>
                </span>
                <button
                  type="button"
                  onClick={() => removeRedirect(row)}
                  aria-label={`Delete redirect ${row.fromPath}`}
                  className="rounded-full border border-terracotta/40 p-2 text-terracotta transition-colors hover:bg-terracotta hover:text-white"
                >
                  <Trash2 className="size-3.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
