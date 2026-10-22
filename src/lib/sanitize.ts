import "server-only";
import sanitizeHtml from "sanitize-html";

/**
 * Server-side sanitization for rich text authored in the admin editor.
 * Defense-in-depth: even if the editor is bypassed, stored HTML is restricted
 * to a safe subset (no scripts, event handlers, iframes or javascript: URLs).
 */
export function sanitizeRichText(input: string): string {
  if (!input) return "";
  return sanitizeHtml(input, {
    allowedTags: [
      "h2",
      "h3",
      "h4",
      "p",
      "br",
      "hr",
      "ul",
      "ol",
      "li",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "a",
      "blockquote",
      "figure",
      "figcaption",
      "img",
      "table",
      "thead",
      "tbody",
      "tr",
      "th",
      "td",
      "caption",
      "code",
      "pre",
      "span",
      "div",
      "sup",
      "sub",
      "details",
      "summary",
    ],
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
      img: ["src", "alt", "title", "width", "height", "loading"],
      span: ["class"],
      div: ["class"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan"],
    },
    allowedClasses: {
      span: ["*"],
      div: ["*"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["http", "https", "data"] },
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          ...(attribs.target === "_blank"
            ? { rel: "noopener noreferrer nofollow" }
            : {}),
        },
      }),
      img: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, loading: attribs.loading ?? "lazy" },
      }),
    },
    disallowedTagsMode: "discard",
  });
}

/** Plain-text sanitizer for single-line values (titles, names). */
export function sanitizeText(input: string, maxLength = 500): string {
  return input.replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, maxLength);
}

/** Multi-line plain text (keeps newlines, strips HTML). */
export function sanitizeMultiline(input: string, maxLength = 5000): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, maxLength);
}
