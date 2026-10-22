import "server-only";
import { adminDelete } from "@/lib/api/factory";
import { deleteTranslation } from "@/lib/services/translation.service";

/** DELETE /api/v1/admin/translations/[id] — remove a translation row. */
export const DELETE = adminDelete("translations.manage", deleteTranslation);
