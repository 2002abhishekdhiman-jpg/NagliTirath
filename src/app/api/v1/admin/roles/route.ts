import "server-only";
import { z } from "zod";
import { withErrors, ok, parseOrThrow } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { listRolesWithPermissions, createRole } from "@/lib/services/role.service";

/** GET /api/v1/admin/roles — roles with their permission keys. */
export const GET = withErrors(async () => {
  await requirePermission("roles.manage");
  return ok(await listRolesWithPermissions());
});

const createSchema = z.object({
  key: z
    .string()
    .trim()
    .min(2)
    .max(50)
    .regex(/^[a-z][a-z0-9_]*$/, "Key must be lowercase letters/numbers/underscores"),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).nullable().optional(),
});

/** POST /api/v1/admin/roles — create a custom role. */
export const POST = withErrors(async (request: Request) => {
  const ctx = await requirePermission("roles.manage");
  await assertCsrf(request);
  const input = parseOrThrow(createSchema, await request.json().catch(() => null));
  const meta = await getRequestMeta();
  const role = await createRole(ctx, input, meta);
  return ok(role, { status: 201 });
});
