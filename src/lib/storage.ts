import "server-only";
import { randomBytes } from "node:crypto";
import { createReadStream, type ReadStream } from "node:fs";
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { payloadTooLarge, unsupportedMedia, notFound } from "@/lib/errors";
import { slugify } from "@/lib/utils";

/**
 * Storage driver.
 *
 * Default: project-local `storage/uploads` (development / single-server).
 * Production deployments should point UPLOAD_DIR at a persistent volume or
 * replace this module with S3-compatible object storage — the exported
 * interface is deliberately small to make that swap straightforward.
 * Uploads are never executed or served from a web root.
 */

const UPLOAD_DIR = path.resolve(
  /* turbopackIgnore: true */ process.env.UPLOAD_DIR ?? path.join(process.cwd(), "storage", "uploads")
);
const MAX_MB = Number(process.env.MAX_UPLOAD_MB ?? 25);
export const MAX_UPLOAD_BYTES = MAX_MB * 1024 * 1024;

export interface AllowedType {
  mime: string;
  ext: string[];
  kinds: Array<"IMAGE" | "AUDIO" | "VIDEO" | "DOCUMENT">;
  signature: (buf: Buffer) => boolean;
}

export const ALLOWED_TYPES: AllowedType[] = [
  {
    mime: "image/jpeg",
    ext: [".jpg", ".jpeg"],
    kinds: ["IMAGE"],
    signature: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    mime: "image/png",
    ext: [".png"],
    kinds: ["IMAGE"],
    signature: (b) =>
      b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  },
  {
    mime: "image/webp",
    ext: [".webp"],
    kinds: ["IMAGE"],
    signature: (b) =>
      b.length > 12 && b.subarray(0, 4).toString("ascii") === "RIFF" &&
      b.subarray(8, 12).toString("ascii") === "WEBP",
  },
  {
    mime: "image/gif",
    ext: [".gif"],
    kinds: ["IMAGE"],
    signature: (b) => b.length > 4 && b.subarray(0, 4).toString("ascii") === "GIF8",
  },
  {
    mime: "application/pdf",
    ext: [".pdf"],
    kinds: ["DOCUMENT"],
    signature: (b) => b.length > 5 && b.subarray(0, 5).toString("ascii") === "%PDF-",
  },
  {
    mime: "audio/mpeg",
    ext: [".mp3"],
    kinds: ["AUDIO"],
    signature: (b) =>
      b.length > 3 &&
      (b.subarray(0, 3).toString("ascii") === "ID3" || (b[0] === 0xff && (b[1]! & 0xe0) === 0xe0)),
  },
  {
    mime: "audio/mp4",
    ext: [".m4a"],
    kinds: ["AUDIO"],
    signature: (b) => b.length > 12 && b.subarray(4, 8).toString("ascii") === "ftyp",
  },
  {
    mime: "audio/wav",
    ext: [".wav"],
    kinds: ["AUDIO"],
    signature: (b) =>
      b.length > 12 && b.subarray(0, 4).toString("ascii") === "RIFF" &&
      b.subarray(8, 12).toString("ascii") === "WAVE",
  },
  {
    mime: "audio/ogg",
    ext: [".ogg", ".oga"],
    kinds: ["AUDIO"],
    signature: (b) => b.length > 4 && b.subarray(0, 4).toString("ascii") === "OggS",
  },
  {
    mime: "video/mp4",
    ext: [".mp4", ".m4v"],
    kinds: ["VIDEO"],
    signature: (b) => b.length > 12 && b.subarray(4, 8).toString("ascii") === "ftyp",
  },
  {
    mime: "video/webm",
    ext: [".webm"],
    kinds: ["VIDEO"],
    signature: (b) =>
      b.length > 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3,
  },
];

function extOf(filename: string): string {
  return path.extname(filename).toLowerCase();
}

export interface ValidatedUpload {
  buffer: Buffer;
  mime: string;
  ext: string;
  kind: "IMAGE" | "AUDIO" | "VIDEO" | "DOCUMENT";
  filename: string;
}

/**
 * Validate size, declared mime, extension and magic bytes.
 * Executables, HTML and SVG uploads are rejected (XSS / code-execution risk).
 */
export function validateUpload(
  buffer: Buffer,
  declaredMime: string,
  filename: string,
  forcedKind?: "IMAGE" | "AUDIO" | "VIDEO" | "DOCUMENT"
): ValidatedUpload {
  if (buffer.byteLength === 0) throw payloadTooLarge("Empty file");
  if (buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw payloadTooLarge(`File exceeds the ${MAX_MB} MB limit`);
  }
  const ext = extOf(filename);
  const match = ALLOWED_TYPES.find((t) => t.ext.includes(ext) && t.mime === declaredMime);
  if (!match) {
    throw unsupportedMedia(
      `Unsupported file type (${declaredMime || "unknown"}${ext ? ` ${ext}` : ""}). Allowed: images (jpg, png, webp, gif), audio (mp3, m4a, wav, ogg), video (mp4, webm), pdf.`
    );
  }
  if (!match.signature(buffer)) {
    throw unsupportedMedia("File content does not match its declared type (signature check failed)");
  }
  const kind = forcedKind ?? match.kinds[0]!;
  if (!match.kinds.includes(kind)) {
    throw unsupportedMedia(`File type ${declaredMime} is not valid for ${kind} uploads`);
  }
  return { buffer, mime: match.mime, ext, kind, filename };
}

/** Build a deterministic-safe storage key: `<kind>/<yyyy>/<mm>/<rand>-<slug><ext>`. */
export function buildKey(kind: "IMAGE" | "AUDIO" | "VIDEO" | "DOCUMENT", filename: string): string {
  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const rand = randomBytes(8).toString("hex");
  const base = slugify(path.basename(filename, extOf(filename))) || "file";
  const ext = extOf(filename) || ".bin";
  return `${kind.toLowerCase()}s/${yyyy}/${mm}/${rand}-${base}${ext.slice(0, 8)}`;
}

/** Resolve a key to an absolute path, guarding against path traversal. */
export function resolveKey(key: string): string {
  const target = path.resolve(UPLOAD_DIR, key);
  const rel = path.relative(UPLOAD_DIR, target);
  if (rel.startsWith("..") || path.isAbsolute(rel)) {
    throw notFound("Invalid file key");
  }
  return target;
}

export async function saveBuffer(key: string, buffer: Buffer): Promise<void> {
  const target = resolveKey(key);
  await mkdir(path.dirname(target), { recursive: true });
  const tmp = `${target}.${randomBytes(4).toString("hex")}.tmp`;
  await writeFile(tmp, buffer);
  await rename(tmp, target);
}

export async function fileExists(key: string): Promise<boolean> {
  try {
    const s = await stat(resolveKey(key));
    return s.isFile();
  } catch {
    return false;
  }
}

export async function readBuffer(key: string): Promise<Buffer> {
  return readFile(resolveKey(key));
}

export function openReadStream(key: string): ReadStream {
  return createReadStream(resolveKey(key));
}

export async function fileSize(key: string): Promise<number | null> {
  try {
    const s = await stat(resolveKey(key));
    return s.size;
  } catch {
    return null;
  }
}

export async function removeFile(key: string): Promise<void> {
  await rm(resolveKey(key), { force: true });
}

/** Normalize an uploaded File to a Buffer (route handlers). */
export async function fileToBuffer(file: File): Promise<Buffer> {
  return Buffer.from(await file.arrayBuffer());
}
