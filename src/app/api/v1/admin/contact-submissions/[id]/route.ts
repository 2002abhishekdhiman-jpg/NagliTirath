import "server-only";
import { z } from "zod";
import { withErrors, ok, parseOrThrow, notFound } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { idParam, parseBody, type RouteCtx } from "@/lib/api/factory";
import {
  getContactSubmission,
  setContactStatus,
  deleteContactSubmission,
} from "@/lib/services/contact.service";

/** GET /api/v1/admin/contact-submissions/[id] — a single submission. */
export const GET = withErrors(async (_request: Request, ctx: RouteCtx) => {
  await requirePermission("contact.manage");
  const id = await idParam(ctx);
  const row = await getContactSubmission(id);
  if (!row) throw notFound("Submission not found");
  return ok(row);
});

const patchSchema = z.object({
  status: z.enum(["NEW", "READ", "REPLIED", "SPAM"]),
});

/** PATCH /api/v1/admin/contact-submissions/[id] — change submission status. */
export const PATCH = withErrors(async (request: Request, ctx: RouteCtx) => {
  const auth = await requirePermission("contact.manage");
  await assertCsrf(request);
  const id = await idParam(ctx);
  const input = parseOrThrow(patchSchema, await parseBody(request));
  const meta = await getRequestMeta();
  const row = await setContactStatus(auth, id, input.status, meta);
  return ok(row);
});

/** DELETE /api/v1/admin/contact-submissions/[id] — delete a submission. */
export const DELETE = withErrors(async (request: Request, ctx: RouteCtx) => {
  const auth = await requirePermission("contact.manage");
  await assertCsrf(request);
  const id = await idParam(ctx);
  const meta = await getRequestMeta();
  await deleteContactSubmission(auth, id, meta);
  return ok({ deleted: true });
});
