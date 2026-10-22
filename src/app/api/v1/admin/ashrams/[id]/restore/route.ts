import "server-only";
import { adminRestore } from "@/lib/api/factory";
import { restoreAshram } from "@/lib/services/ashram.service";

/** POST /api/v1/admin/ashrams/[id]/restore — restore a soft-deleted ashram. */
export const POST = adminRestore("ashrams.update", restoreAshram);
