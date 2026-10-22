"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { adminApi, ApiClientError } from "@/components/admin/api";
import { Input, Checkbox } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

interface RoleOption {
  key: string;
  name: string;
}

interface UserRow {
  id: string;
  email: string;
  name: string;
  status: string;
  mustChangePassword: boolean;
  roles: Array<{ role: { key: string; name: string } }>;
}

/** Create or edit a user (roles, status, must-change flag). */
export function UserForm({
  roles,
  initial,
}: {
  roles: RoleOption[];
  initial?: UserRow | null;
}) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);
  const [name, setName] = React.useState(initial?.name ?? "");
  const [email, setEmail] = React.useState(initial?.email ?? "");
  const [password, setPassword] = React.useState("");
  const [mustChange, setMustChange] = React.useState(initial?.mustChangePassword ?? true);
  const [status, setStatus] = React.useState(initial?.status ?? "ACTIVE");
  const [selectedRoles, setSelectedRoles] = React.useState<string[]>(
    initial?.roles.map((r) => r.role.key) ?? []
  );
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const toggleRole = (key: string) =>
    setSelectedRoles((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      if (isEdit) {
        await adminApi(`/api/v1/admin/users/${initial!.id}`, {
          method: "PATCH",
          body: { name, email, status, roleKeys: selectedRoles, mustChangePassword: mustChange },
        });
      } else {
        await adminApi("/api/v1/admin/users", {
          method: "POST",
          body: { name, email, password, roleKeys: selectedRoles, mustChangePassword: mustChange },
        });
      }
      router.push("/admin/users");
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
        setError("Could not save the user");
      }
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex max-w-xl flex-col gap-5">
      {error && (
        <div role="alert" className="rounded-xl border border-terracotta/30 bg-terracotta/5 px-4 py-3 text-sm text-terracotta">
          {error}
        </div>
      )}
      <Input label="Name" value={name} required error={fieldErrors.name} onChange={(e) => setName(e.target.value)} />
      <Input
        type="email"
        label="Email"
        value={email}
        required
        error={fieldErrors.email}
        onChange={(e) => setEmail(e.target.value)}
      />
      {!isEdit && (
        <Input
          type="password"
          label="Initial password"
          autoComplete="new-password"
          required
          hint="Minimum 10 characters. The user is asked to change it on first sign-in."
          error={fieldErrors.password}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      )}
      {isEdit && (
        <label className="flex flex-col gap-1.5 text-sm font-medium text-brown">
          Status
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-gold/40 bg-white px-4 py-3 text-[0.95rem] font-normal focus:border-saffron focus:outline-none"
          >
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </label>
      )}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium text-brown">Roles</legend>
        {roles.map((role) => (
          <Checkbox
            key={role.key}
            label={`${role.name} (${role.key})`}
            checked={selectedRoles.includes(role.key)}
            onChange={() => toggleRole(role.key)}
          />
        ))}
        {fieldErrors.roleKeys && (
          <p role="alert" className="text-xs font-medium text-terracotta">
            {fieldErrors.roleKeys}
          </p>
        )}
      </fieldset>
      <Checkbox
        label="Require password change at next sign-in"
        checked={mustChange}
        onChange={(e) => setMustChange(e.target.checked)}
      />
      <div>
        <Button type="submit" loading={saving}>
          {isEdit ? "Save user" : "Create user"}
        </Button>
      </div>
    </form>
  );
}

/** Admin password reset for another user. */
export function UserPasswordForm({ userId }: { userId: string }) {
  const [password, setPassword] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState<{ ok: boolean; text: string } | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await adminApi(`/api/v1/admin/users/${userId}/password`, {
        method: "POST",
        body: { password, mustChange: true, revokeSessions: true },
      });
      setMessage({ ok: true, text: "Password updated. Existing sessions were revoked." });
      setPassword("");
    } catch (err) {
      setMessage({
        ok: false,
        text: err instanceof ApiClientError ? err.message : "Could not set the password",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex max-w-md flex-col gap-4">
      <Input
        type="password"
        label="New password"
        autoComplete="new-password"
        required
        hint="Minimum 10 characters. All sessions of this user are revoked."
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {message && (
        <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-emerald-700" : "text-terracotta"}`}>
          {message.text}
        </p>
      )}
      <div>
        <Button type="submit" loading={saving} variant="secondary" size="sm">
          Reset password
        </Button>
      </div>
    </form>
  );
}
