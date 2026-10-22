import "server-only";
import { listGurusAdmin } from "@/lib/services/guru.service";
import { listArticleCategories } from "@/lib/services/article.service";
import { listBookCategoriesAdmin } from "@/lib/services/book.service";

export interface SelectOption {
  value: string;
  label: string;
}

/** Guru select options (id → name), newest edits first, capped at 50. */
export async function guruOptions(): Promise<SelectOption[]> {
  const { items } = await listGurusAdmin({ page: 1, pageSize: 50, status: "ALL" });
  return items.map((g) => ({ value: g.id, label: g.name }));
}

/** Article category options (slug → name). */
export async function articleCategoryOptions(): Promise<SelectOption[]> {
  const cats = await listArticleCategories();
  return cats.map((c) => ({ value: c.slug, label: c.name }));
}

/** Book category options (slug → name). */
export async function bookCategoryOptions(): Promise<SelectOption[]> {
  const cats = await listBookCategoriesAdmin();
  return cats.map((c) => ({ value: c.slug, label: c.name }));
}
