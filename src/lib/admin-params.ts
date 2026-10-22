import "server-only";
import { adminListQuerySchema, type AdminListQuery } from "@/lib/api/factory";

/** Flatten and validate Next.js searchParams for admin list pages. */
export function parseListParams(
  sp: Record<string, string | string[] | undefined>
): AdminListQuery {
  const flat: Record<string, string> = {};
  for (const [key, value] of Object.entries(sp)) {
    if (typeof value === "string") flat[key] = value;
    else if (Array.isArray(value) && typeof value[0] === "string") flat[key] = value[0];
  }
  return adminListQuerySchema.parse(flat);
}

/** Flatten searchParams for passing to client list components. */
export function flatSearchParams(
  sp: Record<string, string | string[] | undefined>
): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(sp)) {
    out[key] = Array.isArray(value) ? value[0] : value;
  }
  return out;
}
