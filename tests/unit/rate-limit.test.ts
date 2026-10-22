import { describe, it, expect } from "vitest";
import { rateLimit, enforceRateLimit, clientKey } from "@/lib/rate-limit";

describe("rateLimit", () => {
  it("allows requests under the limit and counts down", () => {
    const key = `test-a-${Math.random()}`;
    const opts = { name: "unit", windowMs: 60_000, max: 3 };
    expect(rateLimit(key, opts).allowed).toBe(true);
    expect(rateLimit(key, opts).allowed).toBe(true);
    const third = rateLimit(key, opts);
    expect(third.allowed).toBe(true);
    expect(third.remaining).toBe(0);
  });

  it("blocks once the window is exhausted and reports retry-after", () => {
    const key = `test-b-${Math.random()}`;
    const opts = { name: "unit", windowMs: 60_000, max: 2 };
    rateLimit(key, opts);
    rateLimit(key, opts);
    const blocked = rateLimit(key, opts);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("buckets are isolated per key and name", () => {
    const a = `test-c1-${Math.random()}`;
    const b = `test-c2-${Math.random()}`;
    const opts = { name: "unit", windowMs: 60_000, max: 1 };
    expect(rateLimit(a, opts).allowed).toBe(true);
    expect(rateLimit(a, opts).allowed).toBe(false);
    expect(rateLimit(b, opts).allowed).toBe(true);
    expect(rateLimit(a, { ...opts, name: "other" }).allowed).toBe(true);
  });

  it("enforceRateLimit throws an ApiError(429) when exhausted", () => {
    const key = `test-d-${Math.random()}`;
    const opts = { name: "unit", windowMs: 60_000, max: 1 };
    enforceRateLimit(key, opts);
    expect(() => enforceRateLimit(key, opts)).toThrowError(/Too many requests/i);
  });
});

describe("clientKey", () => {
  it("reads the first x-forwarded-for hop", () => {
    const request = new Request("http://localhost", {
      headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" },
    });
    expect(clientKey(request)).toBe("1.2.3.4");
  });

  it("falls back to x-real-ip then unknown", () => {
    expect(clientKey(new Request("http://localhost"))).toBe("unknown");
    const withReal = new Request("http://localhost", { headers: { "x-real-ip": "9.9.9.9" } });
    expect(clientKey(withReal)).toBe("9.9.9.9");
  });
});
