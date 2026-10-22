import "server-only";
import { withErrors, ok, unauthorized } from "@/lib/errors";
import { getAuthContext } from "@/lib/auth/context";
import { assertCsrf, destroySession, getRequestMeta } from "@/lib/auth/session";
import { logout } from "@/lib/services/auth.service";

/** POST /api/v1/auth/logout — revoke the current session. */
export const POST = withErrors(async (request: Request) => {
  const ctx = await getAuthContext();
  if (!ctx) throw unauthorized("No active session");
  await assertCsrf(request);
  const meta = await getRequestMeta();
  await logout(ctx, meta);
  await destroySession();
  return ok({ loggedOut: true });
});
