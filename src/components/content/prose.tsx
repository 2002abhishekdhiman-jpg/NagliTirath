import { cn, stripHtml } from "@/lib/utils";

/**
 * Renders rich-text HTML authored in the admin editor.
 * The HTML is sanitized server-side at write time (sanitize-html) AND at read
 * time here as defense-in-depth before it reaches dangerouslySetInnerHTML.
 */
export function Prose({
  html,
  className,
  lang,
}: {
  html: string | null | undefined;
  className?: string;
  lang?: "hi" | "en";
}) {
  if (!html) return null;
  const safe = sanitizeForRender(html);
  if (!safe) return null;
  return (
    <div
      className={cn("prose-heritage", className)}
      data-lang={lang ?? undefined}
      lang={lang}
      // eslint-disable-next-line react/no-danger -- sanitized above; see sanitizeForRender
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  );
}

/**
 * Conservative read-time sanitizer: strips scripts/styles/event handlers and
 * javascript: URLs from stored HTML. (Write-time sanitization in
 * lib/sanitize.ts is the primary guard; this is the second layer.)
 */
function sanitizeForRender(html: string): string {
  return html
    // Remove dangerous elements with their content.
    .replace(/<\s*(script|style|iframe|object|embed|form|input|button|link|meta)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*(script|style|iframe|object|embed|form|input|button|link|meta)[^>]*\/?\s*>/gi, "")
    // Strip on* event handlers.
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    // Neutralize javascript:/data: URLs in href/src (allow data:image for inline imgs).
    .replace(/\s(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, ' $1="#"')
    .replace(/\s(href|src)\s*=\s*("|')\s*data:(?!image\/)[^"']*\2/gi, ' $1="#"');
}

/** Plain-text preview of rich content. */
export function textOf(html: string | null | undefined, max = 180): string {
  if (!html) return "";
  return stripHtml(html).slice(0, max);
}
