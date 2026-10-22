import "server-only";

/** Offset for a 1-based page number. */
export function offsetFor(page: number, pageSize: number): number {
  return (page - 1) * pageSize;
}

export interface PageMeta {
  /** Index signature keeps PageMeta assignable to generic meta envelopes. */
  [key: string]: unknown;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export function pageMeta(total: number, page: number, pageSize: number): PageMeta {
  const totalPages = pageSize > 0 ? Math.max(1, Math.ceil(total / pageSize)) : 1;
  return {
    total,
    page,
    pageSize,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}

/**
 * Escape LIKE wildcards so user search terms match literally.
 * MySQL's default LIKE escape character is backslash.
 */
export function escapeLike(term: string): string {
  return term.replace(/[\\%_]/g, "\\$&");
}

/** Case-insensitive contains filter safe for LIKE wildcards. */
export function containsInsensitive(term: string) {
  return { contains: escapeLike(term) };
}
