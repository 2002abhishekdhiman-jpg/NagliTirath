import { describe, it, expect } from "vitest";
import {
  slugify,
  excerpt,
  stripHtml,
  formatDate,
  formatDuration,
  formatBytes,
  mediaFileUrl,
  absoluteUrl,
  cn,
} from "@/lib/utils";

describe("slugify", () => {
  it("lowercases and hyphenates", () => {
    expect(slugify("Shri Nangli Tirath Ashram")).toBe("shri-nangli-tirath-ashram");
  });

  it("strips quotes and collapses separators", () => {
    expect(slugify("Bhajan's  &  Aarti!")).toBe("bhajans-aarti");
  });

  it("keeps Devanagari letters (Hindi slugs)", () => {
    const slug = slugify("नंगली तीर्थ");
    expect(slug).not.toBe("");
    expect(slug).toMatch(/[\p{L}]/u);
  });

  it("trims leading/trailing hyphens and caps length", () => {
    expect(slugify("  ---Hello World---  ")).toBe("hello-world");
    expect(slugify("x".repeat(200)).length).toBeLessThanOrEqual(120);
  });
});

describe("html helpers", () => {
  it("stripHtml removes tags and normalises whitespace", () => {
    expect(stripHtml("<p>Hello   <strong>world</strong></p>")).toBe("Hello world");
  });

  it("excerpt truncates with an ellipsis", () => {
    const text = "a".repeat(200);
    const result = excerpt(text, 50);
    expect(result.length).toBeLessThanOrEqual(51);
    expect(result.endsWith("…")).toBe(true);
  });

  it("excerpt keeps short text untouched", () => {
    expect(excerpt("short text", 160)).toBe("short text");
  });
});

describe("formatters", () => {
  it("formatDate returns a readable date", () => {
    expect(formatDate(new Date("2026-01-15T00:00:00Z"))).toMatch(/15/);
    expect(formatDate(null)).toBe("");
  });

  it("formatDuration renders m:ss and h:mm:ss", () => {
    expect(formatDuration(65)).toBe("1:05");
    expect(formatDuration(3661)).toBe("1:01:01");
    expect(formatDuration(null)).toBe("");
  });

  it("formatBytes renders human units", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
  });
});

describe("urls", () => {
  it("mediaFileUrl points at the media delivery API", () => {
    expect(mediaFileUrl("images/2026/01/x.jpg")).toBe("/api/v1/media/file/images/2026/01/x.jpg");
  });

  it("absoluteUrl joins site + path and passes through absolute URLs", () => {
    expect(absoluteUrl("/about")).toMatch(/\/about$/);
    expect(absoluteUrl("https://example.com/x")).toBe("https://example.com/x");
  });
});

describe("cn", () => {
  it("merges tailwind classes and drops conflicts", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
    expect(cn("text-sm", false && "text-lg", "font-bold")).toBe("text-sm font-bold");
  });
});
