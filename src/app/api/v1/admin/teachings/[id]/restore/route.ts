import "server-only";
import { adminRestore } from "@/lib/api/factory";
import { restoreTeaching } from "@/lib/services/teaching.service";

/** POST /api/v1/admin/teachings/[id]/restore — restore a soft-deleted teaching. */
export const POST = adminRestore("teachings.update", restoreTeaching);
