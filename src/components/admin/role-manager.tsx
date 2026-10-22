"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, RotateCcw, Trash2 } from "lucide-react";
import { adminApi, ApiClientError } from "@/components/admin/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { cn } from "@/lib/utils";

interface RoleRow {
  id: string;
  key: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  userCount: number;
  permissions: string[];
}

interface PermissionRow {
  key: string;
  group: string;
  description: string | null;
}

/**
 * Roles & permissions: per-role permission matrix backed by the roles REST
 * API. System roles can be reset to their seeded defaults; custom roles can
 * be created and deleted (only while unassigned).
 */
export function RoleManager({
  initialRoles,
  permissions,
  groups,
}: {
  initialRoles: RoleRow[];
  permissions: PermissionRow[];
  groups: string[];
}) {
  const router = useRouter();
  const [roles, setRoles] = React.useState(initialRoles);
  const [selectedId, setSelectedId] = React.useState(initialRoles[0]?.id ?? "");
  const selected = roles.find((r) => r.id === selectedId) ?? roles[0];
  const [checked, setChecked] = React.useState<Set<string>>(new Set(selected?.permissions ?? []));
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState<{ ok: boolean; text: string } | null>(null);

  const [newKey, setNewKey] = React.useState("");
  const [newName, setNewName] = React.useState("");
  const [creating, setCreating] = React.useState(false);

  // Reset the checkbox set when the selected role changes (render-time
  // state adjustment — no effect, no cascading render).
  const [lastSelectedId, setLastSelectedId] = React.useState(selectedId);
  if (selectedId !== lastSelectedId) {
    setLastSelectedId(selectedId);
    const role = roles.find((r) => r.id === selectedId);
    setChecked(new Set(role?.permissions ?? []));
    setMessage(null);
  }

  const toggle = (key: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleGroup = (group: string, keys: string[]) => {
    setChecked((prev) => {
      const next = new Set(prev);
      const allOn = keys.every((k) => next.has(k));
      for (const k of keys) {
        if (allOn) next.delete(k);
        else next.add(k);
      }
      return next;
    });
  };

  const save = async () => {
    if (!selected) return;
    setSaving(true);
    setMessage(null);
    try {
      await adminApi(`/api/v1/admin/roles/${selected.id}/permissions`, {
        method: "PUT",
        body: { permissionKeys: Array.from(checked) },
      });
      setRoles((prev) =>
        prev.map((r) => (r.id === selected.id ? { ...r, permissions: Array.from(checked) } : r))
      );
      setMessage({ ok: true, text: "Permissions saved." });
    } catch (err) {
      setMessage({
        ok: false,
        text: err instanceof ApiClientError ? err.message : "Could not save permissions",
      });
    } finally {
      setSaving(false);
    }
  };

  const resetDefaults = async () => {
    if (!selected || !window.confirm(`Reset “${selected.name}” to its default permissions?`)) return;
    setSaving(true);
    setMessage(null);
    try {
      await adminApi(`/api/v1/admin/roles/${selected.id}/reset`, { method: "POST" });
      router.refresh();
    } catch (err) {
      setMessage({
        ok: false,
        text: err instanceof ApiClientError ? err.message : "Reset failed",
      });
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!selected || !window.confirm(`Delete the role “${selected.name}”?`)) return;
    try {
      await adminApi(`/api/v1/admin/roles/${selected.id}`, { method: "DELETE" });
      setRoles((prev) => prev.filter((r) => r.id !== selected.id));
      setSelectedId(roles.find((r) => r.id !== selected.id)?.id ?? "");
    } catch (err) {
      window.alert(err instanceof ApiClientError ? err.message : "Delete failed");
    }
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setMessage(null);
    try {
      const role = await adminApi<RoleRow>("/api/v1/admin/roles", {
        method: "POST",
        body: { key: newKey, name: newName },
      });
      setRoles((prev) => [...prev, { ...role, permissions: [], userCount: 0 }]);
      setSelectedId(role.id);
      setNewKey("");
      setNewName("");
    } catch (err) {
      setMessage({
        ok: false,
        text: err instanceof ApiClientError ? err.message : "Could not create the role",
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Roles">
        {roles.map((role) => (
          <button
            key={role.id}
            type="button"
            role="tab"
            aria-selected={role.id === selected?.id}
            onClick={() => setSelectedId(role.id)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm transition-colors",
              role.id === selected?.id
                ? "border-brown bg-brown text-ivory"
                : "border-gold/45 text-brown-700 hover:bg-white"
            )}
          >
            {role.name}
            <span className="ml-1.5 text-xs opacity-70">({role.userCount})</span>
          </button>
        ))}
      </div>

      {selected && (
        <section className="rounded-2xl border border-gold/30 bg-white p-6 shadow-heritage">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg text-brown">
                {selected.name} <span className="text-sm font-normal text-taupe">({selected.key})</span>
              </h2>
              {selected.description && <p className="text-sm text-taupe">{selected.description}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {selected.isSystem && (
                <button
                  type="button"
                  onClick={resetDefaults}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gold/60 px-4 py-2 text-sm text-brown transition-colors hover:bg-cream disabled:opacity-55"
                >
                  <RotateCcw className="size-3.5" aria-hidden />
                  Reset defaults
                </button>
              )}
              {!selected.isSystem && (
                <button
                  type="button"
                  onClick={remove}
                  className="inline-flex items-center gap-1.5 rounded-full border border-terracotta/40 px-4 py-2 text-sm text-terracotta transition-colors hover:bg-terracotta hover:text-white"
                >
                  <Trash2 className="size-3.5" aria-hidden />
                  Delete role
                </button>
              )}
            </div>
          </div>

          {message && (
            <p
              role={message.ok ? "status" : "alert"}
              className={`mb-4 rounded-xl px-4 py-3 text-sm ${
                message.ok ? "border border-emerald-200 bg-emerald-50 text-emerald-800" : "border border-terracotta/30 bg-terracotta/5 text-terracotta"
              }`}
            >
              {message.text}
            </p>
          )}

          <div className="flex flex-col gap-6">
            {groups.map((group) => {
              const groupPerms = permissions.filter((p) => p.group === group);
              const keys = groupPerms.map((p) => p.key);
              const allOn = keys.length > 0 && keys.every((k) => checked.has(k));
              return (
                <div key={group}>
                  <div className="mb-2 flex items-center gap-2">
                    <h3 className="text-sm font-semibold tracking-wide text-brown uppercase">{group}</h3>
                    <button
                      type="button"
                      onClick={() => toggleGroup(group, keys)}
                      className="text-xs font-medium text-terracotta hover:underline"
                    >
                      {allOn ? "Clear group" : "Select group"}
                    </button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {groupPerms.map((perm) => (
                      <label key={perm.key} className="flex items-start gap-2.5 rounded-lg border border-gold/20 bg-cream/40 px-3 py-2 text-sm">
                        <input
                          type="checkbox"
                          checked={checked.has(perm.key)}
                          onChange={() => toggle(perm.key)}
                          className="mt-0.5 size-4 accent-[#C95B2B]"
                        />
                        <span className="min-w-0">
                          <span className="block font-mono text-xs text-brown-700">{perm.key}</span>
                          {perm.description && <span className="block text-xs text-taupe">{perm.description}</span>}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6">
            <Button onClick={save} loading={saving}>
              Save permissions
            </Button>
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-gold/30 bg-white p-6 shadow-heritage">
        <h2 className="mb-3 font-display text-lg text-brown">Create custom role</h2>
        <form onSubmit={create} className="flex max-w-xl flex-wrap items-end gap-4">
          <Input
            label="Key"
            placeholder="guest_editor"
            value={newKey}
            required
            onChange={(e) => setNewKey(e.target.value)}
            hint="lowercase_letters_and_underscores"
          />
          <Input
            label="Display name"
            placeholder="Guest Editor"
            value={newName}
            required
            onChange={(e) => setNewName(e.target.value)}
          />
          <Button type="submit" loading={creating} variant="secondary">
            <Plus className="size-4" aria-hidden />
            Create
          </Button>
        </form>
      </section>
    </div>
  );
}
