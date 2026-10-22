import "server-only";
import { adminRestore } from "@/lib/api/factory";
import { restoreGuru } from "@/lib/services/guru.service";

/** POST /api/v1/admin/gurus/[id]/restore — restore a soft-deleted guru. */
export const POST = adminRestore("gurus.update", restoreGuru);
