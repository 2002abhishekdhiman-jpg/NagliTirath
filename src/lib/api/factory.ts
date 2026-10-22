import "server-only";
import { z } from "zod";
import { withErrors, ok, okList, badRequest, notFound } from "@/lib/errors";
import { requirePermission, type AuthContext } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { listQuerySchema, contentStatusQuery } from "@/lib/schemas/query";

/**
 * Thin route-handler factories over the service layer.
 *
 * Every admin handler: permission check (server-side) → CSRF double-submit →
 * request meta (ip/user-agent for audit) → service call → consistent envelope.
 * Route files stay declarative; business logic lives in `src/lib/services`.
 */

export interface RouteCtx {
  params: Promise<Record<string, string | string[]>>;
}

/** Flat record of query params for Zod parsing. */
export function searchRecord(request: Request): Record<string, string> {
  return Object.fromEntries(new URL(request.url).searchParams.entries());
}

/** Standard admin list query: page/pageSize/q/status. */
export const adminListQuerySchema = listQuerySchema.extend({ status: contentStatusQuery });
export type AdminListQuery = z.infer<typeof adminListQuerySchema>;

export async function parseBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw badRequest("Request body must be a valid JSON object");
  }
}

/** Resolve the `id` path param (throws 400 when absent). */
export async function idParam(ctx: RouteCtx, name = "id"): Promise<string> {
  const params = await ctx.params;
  const value = params[name];
  const id = Array.isArray(value) ? value[0] : value;
  if (!id) throw badRequest(`Missing ${name} path parameter`);
  return decodeURIComponent(id);
}

type ListMeta = { total: number; page: number; pageSize: number } & Record<string, unknown>;
type ListResult = { items: unknown[]; meta: ListMeta };
type ListFn<S> = (query: S) => Promise<ListResult | unknown[]>;
type ItemFn = (id: string) => Promise<unknown>;
type MutateFn = (ctx: AuthContext, input: unknown, meta?: Record<string, unknown>) => Promise<unknown>;
type DeleteFn = (ctx: AuthContext, id: string, meta?: Record<string, unknown>) => Promise<unknown>;

// ─────────────────────────── public reads ───────────────────────────

/**
 * Public paginated/static list endpoint.
 * Accepts an optional query schema; arrays and `{items, meta}` results are
 * both supported.
 */
export function publicList<S extends z.ZodType>(schema: S, fn: ListFn<z.output<S>>) {
  return withErrors(async (request: Request) => {
    const query = schema.parse(searchRecord(request)) as z.output<S>;
    const result = await fn(query);
    if (Array.isArray(result)) return ok(result);
    const { items, meta } = result as ListResult;
    return okList(items as never[], meta);
  });
}

/** Public single-item endpoint (404 when the service returns null). */
export function publicItem(fn: (slug: string) => Promise<unknown>) {
  return withErrors(async (_request: Request, ctx: RouteCtx) => {
    const slug = await idParam(ctx, "slug");
    const item = await fn(slug);
    if (item === null || item === undefined) throw notFound("Resource not found");
    return ok(item);
  });
}

// ───────────────────────────── admin ─────────────────────────────

/** Authenticated, permission-checked paginated list. */
export function adminList<S extends z.ZodType>(permission: string, schema: S, fn: ListFn<z.output<S>>) {
  return withErrors(async (request: Request) => {
    await requirePermission(permission);
    const query = schema.parse(searchRecord(request)) as z.output<S>;
    const result = await fn(query);
    const { items, meta } = result as ListResult;
    return okList(items as never[], meta);
  });
}

/**
 * Authenticated list over an unbounded array service (no service-side
 * pagination — e.g. timeline entries). Returns the array as-is.
 */
export function adminStaticList<S extends z.ZodType>(
  permission: string,
  schema: S,
  fn: (query: z.output<S>) => Promise<unknown[]> | unknown[]
) {
  return withErrors(async (request: Request) => {
    await requirePermission(permission);
    const query = schema.parse(searchRecord(request)) as z.output<S>;
    const items = await fn(query);
    return ok(items);
  });
}

/** Authenticated single-item read. */
export function adminItem(permission: string, fn: ItemFn) {
  return withErrors(async (_request: Request, ctx: RouteCtx) => {
    await requirePermission(permission);
    const item = await fn(await idParam(ctx));
    return ok(item);
  });
}

/** Authenticated create (CSRF-protected, audited by the service). */
export function adminCreate(permission: string, fn: MutateFn) {
  return withErrors(async (request: Request) => {
    const ctx = await requirePermission(permission);
    await assertCsrf(request);
    const meta = await getRequestMeta();
    const data = await fn(ctx, await parseBody(request), meta);
    return ok(data, { status: 201 });
  });
}

/** Authenticated update (CSRF-protected). */
export function adminUpdate(permission: string, fn: (ctx: AuthContext, id: string, input: unknown, meta?: Record<string, unknown>) => Promise<unknown>) {
  return withErrors(async (request: Request, ctx: RouteCtx) => {
    const auth = await requirePermission(permission);
    await assertCsrf(request);
    const meta = await getRequestMeta();
    const data = await fn(auth, await idParam(ctx), await parseBody(request), meta);
    return ok(data);
  });
}

/** Authenticated delete (CSRF-protected). */
export function adminDelete(permission: string, fn: DeleteFn) {
  return withErrors(async (request: Request, ctx: RouteCtx) => {
    const auth = await requirePermission(permission);
    await assertCsrf(request);
    const meta = await getRequestMeta();
    await fn(auth, await idParam(ctx), meta);
    return ok({ deleted: true });
  });
}

/** Authenticated restore of a soft-deleted row (CSRF-protected). */
export function adminRestore(permission: string, fn: DeleteFn) {
  return withErrors(async (request: Request, ctx: RouteCtx) => {
    const auth = await requirePermission(permission);
    await assertCsrf(request);
    const meta = await getRequestMeta();
    const data = await fn(auth, await idParam(ctx), meta);
    return ok(data ?? { restored: true });
  });
}
