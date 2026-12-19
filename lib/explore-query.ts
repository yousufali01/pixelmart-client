import { API_SORT_KEYS, type SortKey } from "@/lib/types";

/**
 * Catalog URL state. The URL is the single source of truth for search,
 * filters, sorting and pagination; every link/form on the page is built from it,
 * so refresh, back/forward and shared links all restore the same results.
 *
 * URL keys: q, category, sort, min, max, minRating, fileType, page
 * (legacy `rating`, `sort=popular` and `sort=featured` links are still understood).
 *
 * The same state drives `/explore` and `/categories/[slug]`; on a category page
 * the category lives in the path, so `scope` keeps it out of the query string.
 */
export interface ExploreQuery {
  q?: string;
  category: string; // "all" when unset
  sort: SortKey; // "relevance" when unset
  min?: number;
  max?: number;
  minRating?: number;
  fileTypes: string[];
  page: number;
  /** Page the links point at, and a category fixed by that path. */
  scope?: { path: string; category?: string };
}

export type ExploreSearchParams = Record<string, string | string[] | undefined>;

const SORT_KEYS: readonly SortKey[] = ["relevance", ...API_SORT_KEYS];
const SORT_ALIASES: Record<string, SortKey> = {
  popular: "best-selling",
  "price-low": "price-asc",
  "price-high": "price-desc",
};

/** File-type filter options: URL value = file extension the backend matches. */
export const FILE_TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: "fig", label: "Figma" },
  { value: "sketch", label: "Sketch" },
  { value: "xd", label: "Adobe XD" },
  { value: "psd", label: "Photoshop" },
  { value: "ai", label: "Illustrator" },
  { value: "svg", label: "SVG" },
  { value: "png", label: "PNG" },
  { value: "jpg", label: "JPG" },
  { value: "pdf", label: "PDF" },
  { value: "zip", label: "ZIP" },
];
const FILE_TYPES = new Set(FILE_TYPE_OPTIONS.map((o) => o.value));

export const SORT_LABELS: Record<SortKey, string> = {
  relevance: "Best match",
  newest: "Newest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  "best-selling": "Best-selling",
  rating: "Highest rated",
};

export const RATING_OPTIONS = [4.5, 4, 3.5, 3];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parseNonNegative(value?: string): number | undefined {
  if (value == null || value.trim() === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/** `fileType=fig,sketch` or repeated `fileType=fig&fileType=sketch`; unknown values are dropped. */
function parseFileTypes(value: string | string[] | undefined): string[] {
  const raw = (Array.isArray(value) ? value : value ? [value] : []).flatMap((v) => v.split(","));
  const picked = new Set(raw.map((v) => v.trim().toLowerCase().replace(/^\./, "")).filter((v) => FILE_TYPES.has(v)));
  // Stable order, so the same selection always produces the same URL.
  return FILE_TYPE_OPTIONS.map((o) => o.value).filter((v) => picked.has(v));
}

export function parseExploreQuery(
  sp: ExploreSearchParams,
  scope?: ExploreQuery["scope"]
): ExploreQuery {
  const q = first(sp.q)?.trim().slice(0, 120) || undefined;
  const category = scope?.category ?? (first(sp.category)?.trim().toLowerCase() || "all");

  const rawSort = first(sp.sort)?.trim().toLowerCase() ?? "";
  const aliased = SORT_ALIASES[rawSort] ?? rawSort;
  const sort: SortKey = (SORT_KEYS as readonly string[]).includes(aliased) ? (aliased as SortKey) : "relevance";

  let min = parseNonNegative(first(sp.min) ?? first(sp.minPrice));
  let max = parseNonNegative(first(sp.max) ?? first(sp.maxPrice));
  if (min != null && max != null && min > max) [min, max] = [max, min];

  const ratingValue = parseNonNegative(first(sp.minRating) ?? first(sp.rating));
  const minRating = ratingValue != null ? Math.min(5, ratingValue) : undefined;

  const pageValue = parseNonNegative(first(sp.page));
  const page = pageValue != null && pageValue >= 1 ? Math.floor(pageValue) : 1;

  return { q, category, sort, min, max, minRating, fileTypes: parseFileTypes(sp.fileType), page, scope };
}

export function exploreSearchParams(query: ExploreQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category && query.category !== "all" && !query.scope?.category) params.set("category", query.category);
  if (query.sort && query.sort !== "relevance") params.set("sort", query.sort);
  if (query.min != null) params.set("min", String(query.min));
  if (query.max != null) params.set("max", String(query.max));
  if (query.minRating != null) params.set("minRating", String(query.minRating));
  if (query.fileTypes.length) params.set("fileType", query.fileTypes.join(","));
  if (query.page > 1) params.set("page", String(query.page));
  return params;
}

export function explorePath(query: ExploreQuery): string {
  return query.scope?.path ?? "/explore";
}

export function exploreHref(query: ExploreQuery, patch: Partial<ExploreQuery> = {}): string {
  const params = exploreSearchParams({ ...query, ...patch });
  return `${explorePath(query)}${params.size ? `?${params}` : ""}`;
}

/** Same page with one file type added or removed (back to page 1). */
export function toggleFileTypeHref(query: ExploreQuery, type: string): string {
  const fileTypes = query.fileTypes.includes(type)
    ? query.fileTypes.filter((t) => t !== type)
    : [...query.fileTypes, type];
  return exploreHref(query, { fileTypes: parseFileTypes(fileTypes.join(",")), page: 1 });
}

/** True when anything narrows the results (the scope's own category doesn't count). */
export function hasActiveFilters(query: ExploreQuery): boolean {
  return (
    Boolean(query.q) ||
    (query.category !== "all" && !query.scope?.category) ||
    query.min != null ||
    query.max != null ||
    query.minRating != null ||
    query.fileTypes.length > 0
  );
}

/** Link that keeps only the scope (and sort, which is not a filter). */
export function clearFiltersHref(query: ExploreQuery): string {
  return exploreHref(query, {
    q: undefined,
    category: query.scope?.category ?? "all",
    min: undefined,
    max: undefined,
    minRating: undefined,
    fileTypes: [],
    page: 1,
  });
}
