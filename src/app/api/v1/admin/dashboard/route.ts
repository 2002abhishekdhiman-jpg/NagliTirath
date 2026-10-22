import "server-only";
import { withErrors, ok } from "@/lib/errors";
import { requirePermission } from "@/lib/auth/context";
import { getDashboardMetrics } from "@/lib/services/dashboard.service";

/** GET /api/v1/admin/dashboard — real database metrics for the admin dashboard. */
export const GET = withErrors(async () => {
  await requirePermission("dashboard.read");
  const metrics = await getDashboardMetrics();
  return ok(metrics);
});
