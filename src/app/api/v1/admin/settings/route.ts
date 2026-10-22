import "server-only";
import { z } from "zod";
import { withErrors, ok, parseOrThrow } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { assertCsrf, getRequestMeta } from "@/lib/auth/session";
import { parseBody } from "@/lib/api/factory";
import { listAllSettings, updateSettingsBulk } from "@/lib/services/site.service";

/** GET /api/v1/admin/settings — all settings (including private). */
export const GET = withErrors(async () => {
  await requirePermission("settings.manage");
  return ok(await listAllSettings());
});

const bulkSchema = z.object({
  settings: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(120),
        value: z.union([z.string(), z.number(), z.boolean(), z.array(z.unknown()), z.record(z.string(), z.unknown()), z.null()]),
      })
    )
    .min(1)
    .max(200),
});

/** PUT /api/v1/admin/settings — bulk update settings by key. */
export const PUT = withErrors(async (request: Request) => {
  const ctx = await requirePermission("settings.manage");
  await assertCsrf(request);
  const input = parseOrThrow(bulkSchema, await parseBody(request));
  const meta = await getRequestMeta();
  await updateSettingsBulk(ctx, input.settings, meta);
  return ok({ updated: input.settings.length });
});
