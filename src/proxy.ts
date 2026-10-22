import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Next.js Proxy (formerly middleware — renamed in Next.js 16).
 *
 * Runs on the Node.js runtime (default), so the Prisma-backed redirect
 * lookup works here. Responsibilities:
 *
 *  1. Legacy URL redirects (database-driven 301s for migrated content).
 *  2. Optimistic admin gate — a fast cookie check that redirects anonymous
 *     visitors away from /admin. This is NEVER the authorization boundary:
 *     every admin page and API route re-checks the session, role and
 *     permission server-side.
 *  3. Baseline security headers on all proxied responses.
 */

const SESSION_COOKIE = "nt_session";
const AUTH_PAGES = ["/admin/login", "/admin/forgot-password", "/admin/reset-password"];

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

function isAuthPage(pathname: string): boolean {
  return AUTH_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Database-driven redirects (content migrated from the original site).
  if (request.method === "GET") {
    try {
      const row = await prisma.redirect.findUnique({
        where: { fromPath: pathname },
        select: { toPath: true, statusCode: true },
      });
      if (row) {
        // Fire-and-forget hit counter — never block or fail the redirect.
        prisma.redirect
          .updateMany({ where: { fromPath: pathname }, data: { hitCount: { increment: 1 } } })
          .catch(() => {});
        const url = request.nextUrl.clone();
        url.pathname = row.toPath;
        url.search = request.nextUrl.search;
        return NextResponse.redirect(url, row.statusCode);
      }
    } catch {
      // A redirect lookup failure must never take the website down.
    }
  }

  // 2. Optimistic admin gate.
  if (pathname.startsWith("/admin") && !isAuthPage(pathname)) {
    if (!request.cookies.has(SESSION_COOKIE)) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
  }

  // 3. Security headers.
  const response = NextResponse.next();
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(key, value);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images/|api/|storage/).*)"],
};
