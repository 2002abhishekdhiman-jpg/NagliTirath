"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";
import { adminApi, ApiClientError } from "@/components/admin/api";
import { Input, Textarea, Select, Checkbox } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import type { FieldSpec, ResourceConfig } from "@/components/admin/types";

/**
 * Generic resource form (create + edit) driven by the config's field specs.
 *
 * Values are coerced to the shapes the Zod service schemas expect (numbers,
 * booleans, ISO datetimes). Server validation errors are mapped back onto the
 * matching fields from the `{path, message}` details envelope.
 */

type FormValues = Record<string, string | boolean>;

function toFormValue(field: FieldSpec, initial: Record<string, unknown> | null): string | boolean {
  const raw = initial?.[field.name];
  if (field.type === "checkbox") return Boolean(raw);
  if (raw === null || raw === undefined) return "";
  if (field.type === "datetime" && typeof raw === "string") {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) {
      const pad = (n: number) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
  }
  return String(raw);
}

function buildPayload(fields: FieldSpec[], values: FormValues): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const field of fields) {
    const value = values[field.name];
    switch (field.type) {
      case "checkbox":
        payload[field.name] = Boolean(value);
        break;
      case "number": {
        const raw = String(value ?? "").trim();
        payload[field.name] = raw === "" ? null : Number(raw);
        break;
      }
      case "datetime": {
        const raw = String(value ?? "").trim();
        payload[field.name] = raw === "" ? null : new Date(raw).toISOString();
        break;
      }
      case "media":
      case "text":
      case "textarea":
      case "richtext":
      case "url":
      case "email":
      case "select": {
        const raw = String(value ?? "").trim();
        if (field.csv) {
          payload[field.name] = raw === "" ? [] : raw.split(",").map((t) => t.trim()).filter(Boolean);
        } else {
          payload[field.name] = raw === "" && !field.required ? null : raw;
        }
        break;
      }
      default:
        payload[field.name] = value;
    }
  }
  return payload;
}

function MediaPicker({
  field,
  value,
  onChange,
  error,
}: {
  field: FieldSpec;
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  const [assets, setAssets] = React.useState<Array<{ id: string; filename: string; kind: string }>>([]);
  const [loading, setLoading] = React.useState(true);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/v1/admin/media?kind=${field.mediaKind ?? "IMAGE"}&pageSize=50`, {
          credentials: "same-origin",
        });
        const json = (await res.json()) as { success: boolean; data?: Array<{ id: string; filename: string; kind: string }> };
        if (!cancelled && json.success) setAssets(json.data ?? []);
        else if (!cancelled) setFailed(true);
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [field.mediaKind]);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`field-${field.name}`} className="text-sm font-medium text-brown">
        {field.label}
        {field.required && <span className="text-terracotta"> *</span>}
      </label>
      <select
        id={`field-${field.name}`}
        value={value}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-gold/40 bg-white px-4 py-3 text-[0.95rem] text-brown focus:border-saffron focus:outline-none aria-[invalid=true]:border-terracotta"
      >
        <option value="">
          {loading ? "Loading files…" : failed ? "Could not load — paste an ID instead" : "Select a file…"}
        </option>
        {assets.map((asset) => (
          <option key={asset.id} value={asset.id}>
            {asset.filename} ({asset.kind})
          </option>
        ))}
        {value && !assets.some((a) => a.id === value) && <option value={value}>Current: {value}</option>}
      </select>
      {field.hint && <p className="text-xs text-taupe">{field.hint}</p>}
      {error && (
        <p role="alert" className="text-xs font-medium text-terracotta">
          {error}
        </p>
      )}
    </div>
  );
}

export function ResourceForm({
  config,
  initial,
  options,
}: {
  config: ResourceConfig;
  initial?: Record<string, unknown> | null;
  /** Extra select options keyed by field name (e.g. guruId → guru list). */
  options?: Record<string, Array<{ value: string; label: string }>>;
}) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);
  const [values, setValues] = React.useState<FormValues>(() => {
    const out: FormValues = {};
    for (const field of config.fields) out[field.name] = toFormValue(field, initial ?? null);
    return out;
  });
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const setValue = (name: string, value: string | boolean) =>
    setValues((prev) => ({ ...prev, [name]: value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFieldErrors({});
    const payload = buildPayload(config.fields, values);
    try {
      if (isEdit) {
        await adminApi(`${config.apiBase}/${encodeURIComponent(String(initial!.id))}`, {
          method: "PATCH",
          body: payload,
        });
      } else {
        await adminApi(config.apiBase, { method: "POST", body: payload });
      }
      router.push(config.basePath);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        const mapped: Record<string, string> = {};
        for (const d of err.details) {
          const key = d.path.split(".").pop() ?? d.path;
          if (!mapped[key]) mapped[key] = d.message;
        }
        setFieldErrors(mapped);
        setError(err.message);
      } else {
        setError("Something went wrong. Please try again.");
      }
      setSaving(false);
    }
  };

  const groups = React.useMemo(() => {
    const ungrouped = config.fields.filter((f) => !f.group);
    const grouped = new Map<string, FieldSpec[]>();
    for (const f of config.fields) {
      if (!f.group) continue;
      const list = grouped.get(f.group) ?? [];
      list.push(f);
      grouped.set(f.group, list);
    }
    return { ungrouped, grouped: Array.from(grouped.entries()) };
  }, [config.fields]);

  const renderField = (field: FieldSpec) => {
    const value = values[field.name] ?? "";
    const error = fieldErrors[field.name];
    switch (field.type) {
      case "textarea":
      case "richtext":
        return (
          <Textarea
            key={field.name}
            label={field.label}
            hint={
              field.hint ??
              (field.type === "richtext" ? "HTML is allowed — it is sanitised on save." : undefined)
            }
            error={error}
            rows={field.rows ?? (field.type === "richtext" ? 14 : 3)}
            className={field.type === "richtext" ? "md:col-span-2" : undefined}
            textareaClassName={field.type === "richtext" ? "font-mono text-sm" : undefined}
            value={String(value)}
            placeholder={field.placeholder}
            required={field.required}
            onChange={(e) => setValue(field.name, e.target.value)}
          />
        );
      case "checkbox":
        return (
          <Checkbox
            key={field.name}
            label={
              <>
                {field.label}
                {field.hint && <span className="mt-0.5 block text-xs text-taupe">{field.hint}</span>}
              </>
            }
            checked={Boolean(value)}
            onChange={(e) => setValue(field.name, e.target.checked)}
          />
        );
      case "select": {
        const opts = options?.[field.name] ?? field.options ?? [];
        return (
          <Select
            key={field.name}
            label={field.label}
            error={error}
            value={String(value)}
            required={field.required}
            onChange={(e) => setValue(field.name, e.target.value)}
          >
            <option value="">{field.placeholder ?? "Select…"}</option>
            {opts.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        );
      }
      case "media":
        return (
          <MediaPicker
            key={field.name}
            field={field}
            value={String(value)}
            error={error}
            onChange={(v) => setValue(field.name, v)}
          />
        );
      case "number":
        return (
          <Input
            key={field.name}
            type="number"
            label={field.label}
            hint={field.hint}
            error={error}
            value={String(value)}
            placeholder={field.placeholder}
            required={field.required}
            onChange={(e) => setValue(field.name, e.target.value)}
          />
        );
      case "datetime":
        return (
          <Input
            key={field.name}
            type="datetime-local"
            label={field.label}
            hint={field.hint}
            error={error}
            value={String(value)}
            required={field.required}
            onChange={(e) => setValue(field.name, e.target.value)}
          />
        );
      default:
        return (
          <Input
            key={field.name}
            type={field.type === "password" ? "password" : field.type === "email" ? "email" : field.type === "url" ? "url" : "text"}
            label={field.label}
            hint={field.hint}
            error={error}
            value={String(value)}
            placeholder={field.placeholder}
            required={field.required}
            onChange={(e) => setValue(field.name, e.target.value)}
          />
        );
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href={config.basePath}
            className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 px-3 py-1.5 text-xs font-medium text-brown transition-colors hover:bg-cream"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Back
          </Link>
          <h1 className="font-display text-2xl text-brown">
            {isEdit ? `Edit ${config.singular}` : `New ${config.singular}`}
          </h1>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-terracotta/30 bg-terracotta/5 px-4 py-3 text-sm text-terracotta"
        >
          {error}
        </div>
      )}

      <form onSubmit={onSubmit} className="flex flex-col gap-8">
        <div className="grid gap-5 rounded-2xl border border-gold/30 bg-white p-6 shadow-heritage md:grid-cols-2">
          {groups.ungrouped.map(renderField)}
        </div>

        {groups.grouped.map(([group, fields]) => (
          <section key={group} className="rounded-2xl border border-gold/30 bg-white p-6 shadow-heritage">
            <h2 className="mb-4 font-display text-lg text-brown">{group}</h2>
            <div className="grid gap-5 md:grid-cols-2">{fields.map(renderField)}</div>
          </section>
        ))}

        <div className="flex items-center gap-3">
          <Button type="submit" loading={saving}>
            <Save className="size-4" aria-hidden />
            {isEdit ? "Save changes" : `Create ${config.singular}`}
          </Button>
          <Link
            href={config.basePath}
            className="rounded-full border border-gold/60 px-5 py-2.5 text-sm text-brown transition-colors hover:bg-cream"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
