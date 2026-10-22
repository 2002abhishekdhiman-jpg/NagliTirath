import "server-only";
import { z } from "zod";
import { withErrors, ok, parseOrThrow, notFound } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { idParam, parseBody, type RouteCtx } from "@/lib/api/factory";
import {
  getMedia,
  getMediaUsage,
  updateMediaMeta,
  deleteMedia,
} from "@/lib/services/media.service";

/** GET /api/v1/admin/media/[id] — asset record plus where it is referenced. */
export const GET = withErrors(async (_request: Request, ctx: RouteCtx) => {
  await requirePermission("media.manage");
  const id = await idParam(ctx);
  const asset = await getMedia(id);
  if (!asset) throw notFound("Media asset not found");
  const usage = await getMediaUsage(id);
  return ok({ asset, usage });
});

const patchSchema = z.object({
  alt: z.string().trim().max(300).nullable().optional(),
  caption: z.string().trim().max(500).nullable().optional(),
  isPublic: z.boolean().optional(),
});

/** PATCH /api/v1/admin/media/[id] — update alt/caption/visibility. */
export const PATCH = withErrors(async (request: Request, ctx: RouteCtx) => {
  const auth = await requirePermission("media.manage");
  await assertCsrf(request);
  const id = await idParam(ctx);
  const input = parseOrThrow(patchSchema, await parseBody(request));
  const meta = await getRequestMeta();
  const asset = await updateMediaMeta(auth, id, input, meta);
  return ok(asset);
});

/** DELETE /api/v1/admin/media/[id] — soft delete (refuses while referenced). */
export const DELETE = withErrors(async (request: Request, ctx: RouteCtx) => {
  const auth = await requirePermission("media.manage");
  await assertCsrf(request);
  const id = await idParam(ctx);
  const force = new URL(request.url).searchParams.get("force") === "true";
  const meta = await getRequestMeta();
  await deleteMedia(auth, id, { force }, meta);
  return ok({ deleted: true });
});
