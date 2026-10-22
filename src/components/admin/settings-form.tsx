"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { adminApi, ApiClientError } from "@/components/admin/api";
import { Button } from "@/components/ui/button";

export interface SettingRow {
  key: string;
  value: unknown;
  group: string;
  isPublic: boolean;
  description: string | null;
}

type Draft = string | boolean | Record<string, unknown>;

function toDraft(row: SettingRow): Draft {
  const v = row.value;
  if (typeof v === "boolean" || typeof v === "string") return v;
  return (v ?? {}) as Record<string, unknown>;
}

function editorKind(row: SettingRow): "boolean" | "stringMap" | "string" | "json" {
  const v = row.value;
  if (typeof v === "boolean") return "boolean";
  if (typeof v === "string") return "string";
  if (v && typeof v === "object" && !Array.isArray(v)) {
    const values = Object.values(v as Record<string, unknown>);
    if (values.every((x) => typeof x === "string" || typeof x === "boolean")) return "stringMap";
  }
  return "json";
}

/**
 * Settings editor: specialized editors for known shapes (homepage section
 * toggles, visit info, contact/social maps) and a JSON editor fallback.
 */
export function SettingsForm({ initial }: { initial: SettingRow[] }) {
  const router = useRouter();
  const [drafts, setDrafts] = React.useState<Record<string, Draft>>(() =>
    Object.fromEntries(initial.map((row) => [row.key, toDraft(row)]))
  );
  const [jsonDrafts, setJsonDrafts] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(
      initial
        .filter((row) => editorKind(row) === "json")
        .map((row) => [row.key, JSON.stringify(row.value ?? {}, null, 2)])
    )
  );
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState<{ ok: boolean; text: string } | null>(null);

  const groups = React.useMemo(() => {
    const map = new Map<string, SettingRow[]>();
    for (const row of initial) {
      const list = map.get(row.group) ?? [];
      list.push(row);
      map.set(row.group, list);
    }
    return Array.from(map.entries());
  }, [initial]);

  const setDraft = (key: string, value: Draft) =>
    setDrafts((prev) => ({ ...prev, [key]: value }));

  const setStringMapEntry = (key: string, entryKey: string, value: string | boolean) =>
    setDrafts((prev) => ({
      ...prev,
      [key]: { ...((prev[key] as Record<string, unknown>) ?? {}), [entryKey]: value },
    }));

  const buildPayload = () => {
    const settings: Array<{ key: string; value: unknown }> = [];
    for (const row of initial) {
      const kind = editorKind(row);
      if (kind === "json") {
        const raw = jsonDrafts[row.key];
        if (raw === undefined) continue;
        try {
          settings.push({ key: row.key, value: JSON.parse(raw) });
        } catch {
          throw new Error(`“${row.key}” contains invalid JSON`);
        }
      } else {
        settings.push({ key: row.key, value: drafts[row.key] });
      }
    }
    return settings;
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const settings = buildPayload();
      await adminApi("/api/v1/admin/settings", { method: "PUT", body: { settings } });
      setMessage({ ok: true, text: "Settings saved. Public pages refresh within a minute." });
      router.refresh();
    } catch (err) {
      setMessage({
        ok: false,
        text:
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Could not save settings",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-8">
      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={`rounded-xl px-4 py-3 text-sm ${
            message.ok
              ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border border-terracotta/30 bg-terracotta/5 text-terracotta"
          }`}
        >
          {message.text}
        </p>
      )}

      {groups.map(([group, rows]) => (
        <section key={group} className="rounded-2xl border border-gold/30 bg-white p-6 shadow-heritage">
          <h2 className="mb-4 font-display text-lg capitalize text-brown">{group}</h2>
          <div className="flex flex-col gap-5">
            {rows.map((row) => {
              const kind = editorKind(row);
              if (kind === "boolean") {
                return (
                  <label key={row.key} className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={Boolean(drafts[row.key])}
                      onChange={(e) => setDraft(row.key, e.target.checked)}
                      className="mt-1 size-4 accent-[#C95B2B]"
                    />
                    <span>
                      <span className="block text-sm font-medium text-brown">{row.key}</span>
                      {row.description && <span className="block text-xs text-taupe">{row.description}</span>}
                    </span>
                  </label>
                );
              }
              if (kind === "string") {
                return (
                  <label key={row.key} className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-brown">{row.key}</span>
                    <input
                      value={String(drafts[row.key] ?? "")}
                      onChange={(e) => setDraft(row.key, e.target.value)}
                      className="rounded-xl border border-gold/40 px-4 py-2.5 text-sm focus:border-saffron focus:outline-none"
                    />
                    {row.description && <span className="text-xs text-taupe">{row.description}</span>}
                  </label>
                );
              }
              if (kind === "stringMap") {
                const map = (drafts[row.key] ?? {}) as Record<string, unknown>;
                return (
                  <fieldset key={row.key} className="flex flex-col gap-3">
                    <legend className="mb-1 text-sm font-medium text-brown">{row.key}</legend>
                    {row.description && <p className="text-xs text-taupe">{row.description}</p>}
                    {row.key === "home.sections"
                      ? Object.entries(map).map(([entryKey, entryValue]) => (
                          <label key={entryKey} className="flex items-center gap-3 text-sm text-brown-700">
                            <input
                              type="checkbox"
                              checked={Boolean(entryValue)}
                              onChange={(e) => setStringMapEntry(row.key, entryKey, e.target.checked)}
                              className="size-4 accent-[#C95B2B]"
                            />
                            {entryKey} section
                          </label>
                        ))
                      : Object.entries(map).map(([entryKey, entryValue]) => (
                          <label key={entryKey} className="flex flex-col gap-1">
                            <span className="text-xs font-medium text-taupe">{entryKey}</span>
                            <textarea
                              value={typeof entryValue === "boolean" ? String(entryValue) : String(entryValue ?? "")}
                              rows={entryKey === "guidelines" || entryKey === "directions" ? 3 : 1}
                              onChange={(e) => setStringMapEntry(row.key, entryKey, e.target.value)}
                              className="rounded-xl border border-gold/40 px-3 py-2 text-sm focus:border-saffron focus:outline-none"
                            />
                          </label>
                        ))}
                  </fieldset>
                );
              }
              return (
                <label key={row.key} className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium text-brown">{row.key} (JSON)</span>
                  <textarea
                    value={jsonDrafts[row.key] ?? ""}
                    rows={6}
                    onChange={(e) => setJsonDrafts((prev) => ({ ...prev, [row.key]: e.target.value }))}
                    className="rounded-xl border border-gold/40 px-3 py-2 font-mono text-xs focus:border-saffron focus:outline-none"
                  />
                  {row.description && <span className="text-xs text-taupe">{row.description}</span>}
                </label>
              );
            })}
          </div>
        </section>
      ))}

      <div>
        <Button type="submit" loading={saving}>
          Save all settings
        </Button>
      </div>
    </form>
  );
}
