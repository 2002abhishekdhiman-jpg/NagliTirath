import { z } from "zod";
import { publicList } from "@/lib/api/factory";
import { listPublishedGurus } from "@/lib/services/guru.service";

/** GET /api/v1/gurus — published guru biographies. */
export const GET = publicList(
  z.object({ featured: z.enum(["true", "false"]).optional() }),
  (q) => listPublishedGurus({ featuredOnly: q.featured === "true" })
);
