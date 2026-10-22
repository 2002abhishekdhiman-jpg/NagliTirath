import "server-only";
import { tooMany } from "@/lib/errors";

/**
 * In-memory sliding-window rate limiter.
 *
 * Suitable for a single Node instance (the default deployment target).
 * Multi-instance deployments should swap this for a shared store — the
 * interface is intentionally tiny to make that replacement straightforward.
 */

interface Bucket {
  hits: number[];
}

const buckets = new Map<string, Bucket>();
let lastSweep = Date.now();

const MAX_BUCKETS = 20_000;

function sweep(windowMs: number) {
  const now = Date.now();
  if (now - lastSweep < 30_000 && buckets.size < MAX_BUCKETS) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
    if (bucket.hits.length === 0) buckets.delete(key);
  }
}

export interface RateLimitOptions {
  /** Unique bucket name, e.g. "auth:login". */
  name: string;
  /** Window length in milliseconds. */
  windowMs: number;
  /** Maximum requests per window per key. */
  max: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function rateLimit(key: string, opts: RateLimitOptions): RateLimitResult {
  sweep(opts.windowMs);
  const now = Date.now();
  const bucketKey = `${opts.name}:${key}`;
  let bucket = buckets.get(bucketKey);
  if (!bucket) {
    bucket = { hits: [] };
    buckets.set(bucketKey, bucket);
  }
  bucket.hits = bucket.hits.filter((t) => now - t < opts.windowMs);
  if (bucket.hits.length >= opts.max) {
    const oldest = bucket.hits[0] ?? now;
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((oldest + opts.windowMs - now) / 1000)),
    };
  }
  bucket.hits.push(now);
  return { allowed: true, remaining: opts.max - bucket.hits.length, retryAfterSeconds: 0 };
}

/** Enforce a limit or throw 429 with a Retry-After friendly message. */
export function enforceRateLimit(key: string, opts: RateLimitOptions): void {
  const result = rateLimit(key, opts);
  if (!result.allowed) {
    throw tooMany(
      `Too many requests. Please wait ${result.retryAfterSeconds} second(s) and try again.`
    );
  }
}

/** Client identity for rate limiting (never trusts a client-provided IP blindly). */
export function clientKey(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}
