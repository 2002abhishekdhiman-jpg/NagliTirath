import "server-only";
import { withErrors, ok } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { parseBody, idParam, type RouteCtx } from "@/lib/api/factory";
import { addImageToAlbum } from "@/lib/services/media-content.service";

/** POST /api/v1/admin/gallery/[id]/images — attach an existing image asset to an album. */
export const POST = withErrors(async (request: Request, ctx: RouteCtx) => {
  const auth = await requirePermission("gallery.update");
  await assertCsrf(request);
  const albumId = await idParam(ctx);
  const input = await parseBody(request);
  const meta = await getRequestMeta();
  const row = await addImageToAlbum(auth, albumId, input, meta);
  return ok(row, { status: 201 });
});
