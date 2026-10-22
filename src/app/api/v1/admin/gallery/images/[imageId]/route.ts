import "server-only";
import { z } from "zod";
import { withErrors, ok, parseOrThrow } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { parseBody, idParam, type RouteCtx } from "@/lib/api/factory";
import {
  updateGalleryImage,
  removeImageFromAlbum,
} from "@/lib/services/media-content.service";

/** PATCH /api/v1/admin/gallery/images/[imageId] — update caption/alt/order. */
export const PATCH = withErrors(async (request: Request, ctx: RouteCtx) => {
  const auth = await requirePermission("gallery.update");
  await assertCsrf(request);
  const imageId = await idParam(ctx, "imageId");
  const input = parseOrThrow(
    z.object({
      caption: z.string().trim().max(300).nullable().optional(),
      alt: z.string().trim().max(200).optional(),
      sortOrder: z.number().int().min(0).max(9999).optional(),
    }),
    await parseBody(request)
  );
  const meta = await getRequestMeta();
  const row = await updateGalleryImage(auth, imageId, input, meta);
  return ok(row);
});

/** DELETE /api/v1/admin/gallery/images/[imageId] — remove an image from its album. */
export const DELETE = withErrors(async (request: Request, ctx: RouteCtx) => {
  const auth = await requirePermission("gallery.update");
  await assertCsrf(request);
  const imageId = await idParam(ctx, "imageId");
  const meta = await getRequestMeta();
  await removeImageFromAlbum(auth, imageId, meta);
  return ok({ deleted: true });
});
