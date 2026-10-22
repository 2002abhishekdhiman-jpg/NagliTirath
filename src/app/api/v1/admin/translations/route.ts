import "server-only";
import { adminList, adminCreate, adminListQuerySchema } from "@/lib/api/factory";
import { z } from "zod";
import {
  listTranslationsAdmin,
  upsertTranslation,
} from "@/lib/services/translation.service";

const listSchema = adminListQuerySchema.extend({
  entityType: z.string().trim().max(40).optional(),
  locale: z.string().trim().max(10).optional(),
});

/** GET /api/v1/admin/translations — paginated translation rows. */
export const GET = adminList("translations.manage", listSchema, listTranslationsAdmin);

/** POST /api/v1/admin/translations — create or update a translation (upsert). */
export const POST = adminCreate("translations.manage", upsertTranslation);
