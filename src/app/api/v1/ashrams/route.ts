import { z } from "zod";
import { publicList } from "@/lib/api/factory";
import { listPublishedAshrams } from "@/lib/services/ashram.service";

/** GET /api/v1/ashrams — published ashrams. */
export const GET = publicList(z.object({}), () => listPublishedAshrams());
