import { z } from "zod";
import { publicList } from "@/lib/api/factory";
import { listPublishedPages } from "@/lib/services/page.service";

/** GET /api/v1/pages — published pages (sitemap-visible). */
export const GET = publicList(z.object({}), () => listPublishedPages());
