import "server-only";
import { adminRestore } from "@/lib/api/factory";
import { restorePage } from "@/lib/services/page.service";

/** POST /api/v1/admin/pages/[id]/restore — restore a soft-deleted page. */
export const POST = adminRestore("pages.update", restorePage);
