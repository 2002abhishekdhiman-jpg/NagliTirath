import "server-only";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notFound } from "@/lib/errors";
import { readBuffer } from "@/lib/storage";
import { logger } from "@/lib/logger";

/**
 * GET /api/v1/media/file/[...key] — serves stored media assets publicly.
 *
 * Only assets flagged `isPublic` and not soft-deleted are served. Supports
 * HTTP Range requests (required for <audio>/<video> seeking). Files live
 * outside the web root; this is the single, controlled delivery path.
 */

interface RouteCtx {
  params: Promise<{ key: string[] }>;
}

function parseRange(range: string | null, size: number): { start: number; end: number } | null {
  if (!range) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!match) return null;
  const [, startRaw, endRaw] = match;
  let start = startRaw ? Number(startRaw) : 0;
  let end = endRaw ? Number(endRaw) : size - 1;
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  if (!startRaw && !endRaw) return null;
  if (!endRaw) end = size - 1;
  if (!startRaw) {
    // suffix range: last N bytes
    start = Math.max(0, size - (end || 0));
    end = size - 1;
  }
  if (start >= size || start > end) return null;
  return { start, end: Math.min(end, size - 1) };
}

export async function GET(request: Request, ctx: RouteCtx) {
  try {
    const { key: parts } = await ctx.params;
    const key = parts.map((p) => decodeURIComponent(p)).join("/");
    if (!key || key.includes("..")) throw notFound("File not found");

    const asset = await prisma.mediaAsset.findFirst({
      where: { key, deletedAt: null, isPublic: true },
      select: { key: true, mimeType: true, sizeBytes: true, kind: true, filename: true },
    });
    if (!asset) throw notFound("File not found");

    const buffer = await readBuffer(asset.key);
    const size = buffer.byteLength;
    const etag = `"${createHash("sha1").update(asset.key).digest("hex").slice(0, 16)}-${size}"`;
    const baseHeaders: Record<string, string> = {
      "Content-Type": asset.mimeType,
      "Accept-Ranges": "bytes",
      ETag: etag,
      // Uploaded assets are immutable (content-addressed by random key).
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Disposition": `inline; filename="${asset.filename.replace(/[^\w.\- ]/g, "_")}"`,
      "X-Content-Type-Options": "nosniff",
    };

    if (request.headers.get("if-none-match") === etag) {
      return new Response(null, { status: 304, headers: baseHeaders });
    }

    const range = parseRange(request.headers.get("range"), size);
    if (range) {
      const chunk = buffer.subarray(range.start, range.end + 1);
      return new Response(new Uint8Array(chunk), {
        status: 206,
        headers: {
          ...baseHeaders,
          "Content-Length": String(chunk.byteLength),
          "Content-Range": `bytes ${range.start}-${range.end}/${size}`,
        },
      });
    }

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: { ...baseHeaders, "Content-Length": String(size) },
    });
  } catch (err) {
    if (err instanceof Error && "status" in err && (err as { status: number }).status === 404) {
      return NextResponse.json(
        { success: false, error: { message: "File not found", code: "not_found" } },
        { status: 404 }
      );
    }
    logger.error({ err }, "media file delivery failed");
    return NextResponse.json(
      { success: false, error: { message: "Could not load file", code: "internal_error" } },
      { status: 500 }
    );
  }
}
