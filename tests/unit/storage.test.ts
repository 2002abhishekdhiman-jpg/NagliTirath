import { describe, it, expect } from "vitest";
import { validateUpload, buildKey, resolveKey, MAX_UPLOAD_BYTES } from "@/lib/storage";

// Minimal fixtures with valid magic bytes.
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0]);
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const mp3 = Buffer.from([0x49, 0x44, 0x33, 0x04, 0, 0, 0, 0]);
const pdf = Buffer.from("%PDF-1.4\n%fake".split("").map((c) => c.charCodeAt(0)));
const elf = Buffer.from([0x7f, 0x45, 0x4c, 0x46, 0, 0, 0, 0]);

describe("validateUpload", () => {
  it("accepts valid images, audio and documents", () => {
    expect(validateUpload(jpeg, "image/jpeg", "photo.jpg").kind).toBe("IMAGE");
    expect(validateUpload(png, "image/png", "photo.png").kind).toBe("IMAGE");
    expect(validateUpload(mp3, "audio/mpeg", "bhajan.mp3").kind).toBe("AUDIO");
    expect(validateUpload(pdf, "application/pdf", "book.pdf").kind).toBe("DOCUMENT");
  });

  it("rejects executables and unknown extensions", () => {
    expect(() => validateUpload(elf, "application/octet-stream", "run.bin")).toThrowError(
      /Unsupported file type/i
    );
    expect(() => validateUpload(jpeg, "image/jpeg", "photo.svg")).toThrowError(/Unsupported/i);
  });

  it("rejects a mismatch between declared type and content (signature check)", () => {
    expect(() => validateUpload(elf, "image/jpeg", "fake.jpg")).toThrowError(/signature/i);
  });

  it("rejects empty and oversized files", () => {
    expect(() => validateUpload(Buffer.alloc(0), "image/jpeg", "empty.jpg")).toThrowError();
    const huge = Buffer.alloc(MAX_UPLOAD_BYTES + 1, 0xff);
    expect(() => validateUpload(huge, "image/jpeg", "huge.jpg")).toThrowError(/limit/i);
  });

  it("respects a forced kind", () => {
    expect(() => validateUpload(jpeg, "image/jpeg", "photo.jpg", "AUDIO")).toThrowError(/not valid/i);
  });
});

describe("buildKey", () => {
  it("produces kind-prefixed, dated, randomised keys", () => {
    const key = buildKey("IMAGE", "My Photo (1).jpg");
    expect(key).toMatch(/^images\/\d{4}\/\d{2}\/[0-9a-f]{16}-[\w-]+\.jpg$/);
  });

  it("sanitises weird filenames", () => {
    const key = buildKey("DOCUMENT", "../../etc/passwd.pdf");
    expect(key).not.toContain("..");
    expect(key.startsWith("documents/")).toBe(true);
  });
});

describe("resolveKey", () => {
  it("resolves keys inside the upload dir", () => {
    // Platform-agnostic: Windows resolves with backslashes.
    const resolved = resolveKey("images/2026/01/a.jpg").replace(/\\/g, "/");
    expect(resolved.endsWith("images/2026/01/a.jpg")).toBe(true);
  });

  it("throws on path traversal attempts", () => {
    expect(() => resolveKey("../../../etc/passwd")).toThrowError();
    expect(() => resolveKey("/etc/passwd")).toThrowError();
  });
});
