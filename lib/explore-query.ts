import { API_SORT_KEYS, type SortKey } from "@/lib/types";

/**
 * Explore page URL state. The URL is the single source of truth for search,
 * filters, sorting and pagination; every link/form on the page is built from it.
 *
 * URL keys: q, category, sort, min, max, minRating, page
 * (legacy `rating` and `sort=featured` links are still understood).
 */
export interface ExploreQuery {
  q?: string;
  category: string; // "all" when unset
  sort: SortKey; // "relevance" when unset
  min?: number;
  max?: number;
  minRating?: number;
  page: number;
}

export type ExploreSearchParams = Record<string, string | string[] | undefined>;

const SORT_KEYS: readonly SortKey[] = ["relevance", ...API_SORT_KEYS];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parseNonNegative(value?: string): number | undefined {
  if (value == null || value.trim() === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export function parseExploreQuery(sp: ExploreSearchParams): ExploreQuery {
  const q = first(sp.q)?.trim().slice(0, 120) || undefined;
  const category = first(sp.category)?.trim().toLowerCase() || "all";

  const rawSort = first(sp.sort) as SortKey | undefined;
  const sort: SortKey = rawSort && SORT_KEYS.includes(rawSort) ? rawSort : "relevance";

  let min = parseNonNegative(first(sp.min));
  let max = parseNonNegative(first(sp.max));
  if (min != null && max != null && min > max) [min, max] = [max, min];

  const ratingValue = parseNonNegative(first(sp.minRating) ?? first(sp.rating));
  const minRating = ratingValue != null ? Math.min(5, ratingValue) : undefined;

  const pageValue = parseNonNegative(first(sp.page));
  const page = pageValue != null && pageValue >= 1 ? Math.floor(pageValue) : 1;

  return { q, category, sort, min, max, minRating, page };
}

export function exploreSearchParams(query: ExploreQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category && query.category !== "all") params.set("category", query.category);
  if (query.sort && query.sort !== "relevance") params.set("sort", query.sort);
  if (query.min != null) params.set("min", String(query.min));
  if (query.max != null) params.set("max", String(query.max));
  if (query.minRating != null) params.set("minRating", String(query.minRating));
  if (query.page > 1) params.set("page", String(query.page));
  return params;
}

export function exploreHref(query: ExploreQuery, patch: Partial<ExploreQuery> = {}): string {
  const params = exploreSearchParams({ ...query, ...patch });
  return `/explore${params.size ? `?${params}` : ""}`;
}
