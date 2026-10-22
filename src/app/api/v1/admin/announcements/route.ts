import "server-only";
import { adminStaticList, adminCreate, adminListQuerySchema } from "@/lib/api/factory";
import {
  listAnnouncementsAdmin,
  createAnnouncement,
} from "@/lib/services/site.service";

/** GET /api/v1/admin/announcements — all announcements (ordered). */
export const GET = adminStaticList("announcements.read", adminListQuerySchema, () =>
  listAnnouncementsAdmin()
);

/** POST /api/v1/admin/announcements — create an announcement. */
export const POST = adminCreate("announcements.create", createAnnouncement);
