import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { unauthorized, forbidden, ApiError } from "@/lib/errors";

export const SESSION_COOKIE = "nt_session";
export const CSRF_COOKIE = "nt_csrf";
const SESSION_TTL_HOURS = Number(process.env.SESSION_TTL_HOURS ?? 72);
const SLIDING_REFRESH_MS = 5 * 60 * 1000;

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export async function createSession(userId: string, meta: { ip?: string | null; userAgent?: string | null }) {
  const token = randomBytes(32).toString("base64url");
  const csrfToken = randomBytes(24).toString("base64url");
  const ttlSeconds = SESSION_TTL_HOURS * 3600;
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

  await prisma.session.create({
    data: {
      userId,
      tokenHash: sha256(token),
      csrfToken,
      expiresAt,
      ip: meta.ip ?? null,
      userAgent: meta.userAgent?.slice(0, 300) ?? null,
    },
  });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, cookieOptions(ttlSeconds));
  // Readable by client JS so admin fetches can echo it as x-csrf-token.
  jar.set(CSRF_COOKIE, csrfToken, { ...cookieOptions(ttlSeconds), httpOnly: false });
  return { csrfToken };
}

export interface RawSession {
  id: string;
  userId: string;
  csrfToken: string;
  expiresAt: Date;
  lastSeenAt: Date;
}

/** Read the raw session row for the current request (null when anonymous). */
export async function getRawSession(): Promise<RawSession | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const tokenHash = sha256(token);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    select: { id: true, userId: true, csrfToken: true, expiresAt: true, lastSeenAt: true, revokedAt: true },
  });
  if (!session || session.revokedAt || session.expiresAt.getTime() < Date.now()) {
    if (session && !session.revokedAt && session.expiresAt.getTime() < Date.now()) {
      await prisma.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } }).catch(() => {});
    }
    return null;
  }
  // Sliding activity refresh (bounded write rate).
  if (Date.now() - session.lastSeenAt.getTime() > SLIDING_REFRESH_MS) {
    const ttlMs = SESSION_TTL_HOURS * 3600 * 1000;
    await prisma.session
      .update({
        where: { id: session.id },
        data: { lastSeenAt: new Date(), expiresAt: new Date(Date.now() + ttlMs) },
      })
      .catch(() => {});
  }
  return session;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session
      .updateMany({ where: { tokenHash: sha256(token), revokedAt: null }, data: { revokedAt: new Date() } })
      .catch(() => {});
  }
  jar.delete(SESSION_COOKIE);
  jar.delete(CSRF_COOKIE);
}

/** Revoke every session for a user (password reset / forced logout). */
export async function revokeAllSessions(userId: string): Promise<void> {
  await prisma.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

/**
 * CSRF double-submit check for authenticated mutations.
 * Custom header requirement also forces a CORS preflight for cross-origin calls.
 */
export async function assertCsrf(request: Request): Promise<void> {
  const session = await getRawSession();
  if (!session) throw unauthorized();
  const header = request.headers.get("x-csrf-token") ?? "";
  const expected = Buffer.from(session.csrfToken);
  const received = Buffer.from(header);
  const valid =
    expected.length === received.length && timingSafeEqual(expected, received);
  if (!valid) {
    throw new ApiError(403, "Invalid or missing CSRF token", "csrf");
  }
}

/** Reject cross-site browser mutations for public endpoints. */
export async function assertSameOrigin(request: Request): Promise<void> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (!origin) {
    // No Origin: non-browser client or same-origin form GET. For mutations from
    // browsers, Sec-Fetch-Site still identifies the initiator.
    if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
      throw forbidden("Cross-origin request rejected");
    }
    return;
  }
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw forbidden("Invalid origin header");
  }
  const host = request.headers.get("host") ?? new URL(siteUrl).host;
  if (originHost !== host && origin !== siteUrl) {
    throw forbidden("Cross-origin request rejected");
  }
}

/** Best-effort client IP for auditing / rate limiting. */
export async function getRequestMeta(): Promise<{ ip: string | null; userAgent: string | null }> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  const ip = fwd ? fwd.split(",")[0]!.trim() : (h.get("x-real-ip") ?? null);
  return { ip, userAgent: h.get("user-agent") };
}
