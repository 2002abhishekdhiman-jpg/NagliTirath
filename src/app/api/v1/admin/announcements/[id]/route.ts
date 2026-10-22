import "server-only";
import { adminItem, adminUpdate, adminDelete } from "@/lib/api/factory";
import { prisma } from "@/lib/prisma";
import { notFound } from "@/lib/errors";
import {
  updateAnnouncement,
  deleteAnnouncement,
} from "@/lib/services/site.service";

async function getAnnouncement(id: string) {
  const row = await prisma.announcement.findUnique({ where: { id } });
  if (!row) throw notFound("Announcement not found");
  return row;
}

/** GET /api/v1/admin/announcements/[id] — a single announcement. */
export const GET = adminItem("announcements.read", getAnnouncement);

/** PATCH /api/v1/admin/announcements/[id] — update an announcement. */
export const PATCH = adminUpdate("announcements.update", updateAnnouncement);

/** DELETE /api/v1/admin/announcements/[id] — delete an announcement. */
export const DELETE = adminDelete("announcements.delete", deleteAnnouncement);
