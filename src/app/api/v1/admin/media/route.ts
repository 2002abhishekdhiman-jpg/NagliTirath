import "server-only";
import { z } from "zod";
import { withErrors, ok, okList, badRequest, parseOrThrow } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { searchRecord, adminListQuerySchema } from "@/lib/api/factory";
import { listMedia, uploadMedia } from "@/lib/services/media.service";
import { fileToBuffer } from "@/lib/storage";

const listSchema = adminListQuerySchema.extend({
  kind: z.enum(["IMAGE", "AUDIO", "VIDEO", "DOCUMENT", "ALL"]).default("ALL"),
  publicOnly: z.enum(["true", "false"]).optional(),
});

/** GET /api/v1/admin/media — media library (filter by kind, search by filename). */
export const GET = withErrors(async (request: Request) => {
  await requirePermission("media.manage");
  const query = listSchema.parse(searchRecord(request));
  const { items, meta } = await listMedia({
    ...query,
    publicOnly: query.publicOnly === "true",
  });
  return okList(items, meta);
});

/**
 * POST /api/v1/admin/media — multipart upload (fields: file, alt?, caption?,
 * isPublic?). MIME, extension and magic-byte signatures are validated.
 */
export const POST = withErrors(async (request: Request) => {
  const ctx = await requirePermission("media.manage");
  await assertCsrf(request);
  const meta = await getRequestMeta();
  const form = await request.formData().catch(() => {
    throw badRequest("Expected multipart/form-data with a file field");
  });
  const file = form.get("file");
  if (!(file instanceof File)) throw badRequest("Missing file field");
  const buffer = await fileToBuffer(file);
  const asset = await uploadMedia(
    ctx,
    { buffer, mime: file.type, name: file.name },
    {
      alt: (form.get("alt") as string) || undefined,
      caption: (form.get("caption") as string) || undefined,
      isPublic: form.get("isPublic") !== "false",
    },
    meta
  );
  return ok(asset, { status: 201 });
});
