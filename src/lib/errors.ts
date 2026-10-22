import "server-only";
import { NextResponse } from "next/server";
import { ZodError, type ZodType, type z } from "zod";
import { logger } from "@/lib/logger";

/** Application error with an HTTP status and safe public message. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, message: string, code = "error", details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (msg = "Invalid request", details?: unknown) =>
  new ApiError(400, msg, "bad_request", details);
export const unauthorized = (msg = "Authentication required") =>
  new ApiError(401, msg, "unauthorized");
export const forbidden = (msg = "You do not have permission to perform this action") =>
  new ApiError(403, msg, "forbidden");
export const notFound = (msg = "Resource not found") => new ApiError(404, msg, "not_found");
export const conflict = (msg = "Resource already exists", details?: unknown) =>
  new ApiError(409, msg, "conflict", details);
export const tooMany = (msg = "Too many requests, please try again later") =>
  new ApiError(429, msg, "rate_limited");
export const payloadTooLarge = (msg = "Uploaded file is too large") =>
  new ApiError(413, msg, "payload_too_large");
export const unsupportedMedia = (msg = "Unsupported file type") =>
  new ApiError(415, msg, "unsupported_media_type");

/** Consistent success envelope for the REST API. */
export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ success: true, data }, init);
}

export function okList<T>(
  items: T[],
  meta: { total: number; page: number; pageSize: number; [k: string]: unknown },
  init?: ResponseInit
) {
  return NextResponse.json({ success: true, data: items, meta }, init);
}

/** Consistent error envelope for the REST API. */
export function errorResponse(
  status: number,
  message: string,
  code = "error",
  details?: unknown
) {
  return NextResponse.json({ success: false, error: { message, code, details } }, { status });
}

function zodDetails(err: ZodError) {
  return err.issues.map((i) => ({
    path: i.path.join("."),
    message: i.message,
  }));
}

/**
 * Wrap a route handler with centralized error handling:
 * Zod → 400 with field details, ApiError → its status, unknown → 500 without
 * leaking stack traces or internals in production responses.
 */
export function withErrors<T extends unknown[]>(
  handler: (...args: T) => Promise<Response>
): (...args: T) => Promise<Response> {
  return async (...args: T) => {
    try {
      return await handler(...args);
    } catch (err) {
      // Never swallow Next.js prerender/framework control-flow signals
      // (e.g. "bail out of prerendering because it used request.url" or
      // cookies() rejections during prerender with Cache Components).
      // Converting these to 500s would silently prerender broken routes.
      if (err && typeof err === "object" && "digest" in err) {
        const digest = (err as { digest?: unknown }).digest;
        if (
          typeof digest === "string" &&
          (digest.startsWith("NEXT_") ||
            digest === "HANGING_PROMISE_REJECTION" ||
            digest === "NEXT_PRERENDER_INTERRUPTED")
        ) {
          throw err;
        }
      }
      if (err instanceof ZodError) {
        return errorResponse(400, "Validation failed", "validation_error", zodDetails(err));
      }
      if (err instanceof ApiError) {
        if (err.status >= 500) logger.error({ err, code: err.code }, err.message);
        return errorResponse(err.status, err.message, err.code, err.details);
      }
      logger.error({ err }, "Unhandled API error");
      const message =
        process.env.NODE_ENV === "production"
          ? "Internal server error"
          : err instanceof Error
            ? err.message
            : "Internal server error";
      return errorResponse(500, message, "internal_error");
    }
  };
}

/** Parse input with a Zod schema, converting failures to ApiError(400). */
export function parseOrThrow<S extends ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new ApiError(400, "Validation failed", "validation_error", zodDetails(result.error));
  }
  return result.data;
}
