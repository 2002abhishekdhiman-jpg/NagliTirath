"use client";

/**
 * Admin client fetch helper.
 *
 * Every mutating request echoes the readable CSRF cookie as the
 * `x-csrf-token` header (double-submit pattern enforced server-side).
 * Responses use the `{ success, data | error }` envelope from `@/lib/errors`.
 */

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Array<{ path: string; message: string }>;

  constructor(
    status: number,
    message: string,
    code = "error",
    details: Array<{ path: string; message: string }> = []
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  /** First validation message for a given field, if any. */
  fieldError(name: string): string | undefined {
    return this.details.find((d) => d.path === name || d.path.endsWith(`.${name}`))?.message;
  }
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]!) : null;
}

export function getCsrfToken(): string | null {
  return readCookie("nt_csrf");
}

interface ApiOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
}

export async function adminApi<T = unknown>(path: string, opts: ApiOptions = {}): Promise<T> {
  const method = opts.method ?? "GET";
  const mutating = method !== "GET";
  const res = await fetch(path, {
    method,
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(mutating ? { "x-csrf-token": getCsrfToken() ?? "" } : {}),
    },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  const json = (await res.json().catch(() => null)) as
    | { success: boolean; data?: T; error?: { message?: string; code?: string; details?: unknown } }
    | null;

  if (!res.ok || !json?.success) {
    const details = Array.isArray(json?.error?.details)
      ? (json!.error!.details as Array<{ path: string; message: string }>)
      : [];
    throw new ApiClientError(
      res.status,
      json?.error?.message ?? `Request failed (${res.status})`,
      json?.error?.code ?? "error",
      details
    );
  }
  return json.data as T;
}

/** Multipart upload helper (media library). CSRF header included. */
export async function adminUpload<T = unknown>(path: string, formData: FormData): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    credentials: "same-origin",
    headers: { "x-csrf-token": getCsrfToken() ?? "" },
    body: formData,
  });
  const json = (await res.json().catch(() => null)) as
    | { success: boolean; data?: T; error?: { message?: string; code?: string; details?: unknown } }
    | null;
  if (!res.ok || !json?.success) {
    const details = Array.isArray(json?.error?.details)
      ? (json!.error!.details as Array<{ path: string; message: string }>)
      : [];
    throw new ApiClientError(
      res.status,
      json?.error?.message ?? `Upload failed (${res.status})`,
      json?.error?.code ?? "error",
      details
    );
  }
  return json.data as T;
}
