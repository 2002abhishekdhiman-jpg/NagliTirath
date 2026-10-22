import { publicItem } from "@/lib/api/factory";
import { getPublishedAlbum } from "@/lib/services/media-content.service";

/** GET /api/v1/gallery/[slug] — published album with its images. */
export const GET = publicItem(getPublishedAlbum);
