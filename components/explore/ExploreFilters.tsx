import Link from "next/link";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";

import {
  FILE_TYPE_OPTIONS,
  RATING_OPTIONS,
  SORT_LABELS,
  clearFiltersHref,
  explorePath,
  exploreSearchParams,
  exploreHref as hrefWith,
  hasActiveFilters,
  toggleFileTypeHref,
  type ExploreQuery as Query,
} from "@/lib/explore-query";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface CategoryChip {
  slug: string;
  name: string;
}

/** Hidden inputs that carry the current URL state through a GET form, minus `omit`. */
function HiddenState({ query, omit }: { query: Query; omit: string[] }) {
  const params = exploreSearchParams({ ...query, page: 1 });
  return (
    <>
      {[...params.entries()]
        .filter(([key]) => !omit.includes(key))
        .map(([key, value]) => (
          <input key={key} type="hidden" name={key} value={value} />
        ))}
    </>
  );
}

/* --------------------------------------------------------------- search bar */

export function SearchBar({ query }: { query: Query }) {
  return (
    <form action={explorePath(query)} method="GET" role="search" className="relative w-full sm:max-w-md">
      <HiddenState query={query} omit={["q"]} />
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        // Remount when the URL changes (back/forward), so the box shows the current search.
        key={query.q ?? ""}
        type="search"
        name="q"
        defaultValue={query.q ?? ""}
        maxLength={120}
        placeholder="Search products by name, description or tag…"
        aria-label="Search products"
        className="h-10 w-full rounded-xl border border-input bg-background pl-10 pr-4 text-sm shadow-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
      />
    </form>
  );
}

/* ----------------------------------------------------------- category chips */

export function CategoryChips({
  query,
  categories,
}: {
  query: Query;
  categories: CategoryChip[];
}) {
  const active = query.category ?? "all";

  return (
    <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
      <Link
        href={hrefWith(query, { category: "all", page: 1 })}
        className={cn(
          "shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-all",
          active === "all"
            ? "border-primary bg-primary text-primary-foreground shadow-[0_8px_20px_-10px_hsl(var(--primary)/0.8)]"
            : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-primary"
        )}
      >
        All products
      </Link>
      {categories.map((category) => (
        <Link
          key={category.slug}
          href={hrefWith(query, { category: category.slug, page: 1 })}
          className={cn(
            "shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-all",
            active === category.slug
              ? "border-primary bg-primary text-primary-foreground shadow-[0_8px_20px_-10px_hsl(var(--primary)/0.8)]"
              : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-primary"
          )}
        >
          {category.name}
        </Link>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ filter panel */

export function FilterPanel({ query, total }: { query: Query; total: number }) {
  const hasFilters =
    query.min != null || query.max != null || query.minRating != null || query.fileTypes.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-wide">
          <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden />
          Filters
        </h3>
        {hasFilters && (
          <Link
            href={hrefWith(query, { min: undefined, max: undefined, minRating: undefined, fileTypes: [], page: 1 })}
            className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary"
          >
            <X className="h-3 w-3" />
            Clear
          </Link>
        )}
      </div>

      {/* Price */}
      <form action={explorePath(query)} method="GET" className="space-y-3">
        <HiddenState query={query} omit={["min", "max"]} />
        <p className="text-sm font-semibold">Price range</p>
        <div className="flex items-center gap-2">
          <input
            key={`min-${query.min ?? ""}`}
            type="number"
            name="min"
            min={0}
            step="0.01"
            defaultValue={query.min ?? ""}
            placeholder="Min"
            aria-label="Minimum price"
            className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <span className="text-muted-foreground">–</span>
          <input
            key={`max-${query.max ?? ""}`}
            type="number"
            name="max"
            min={0}
            step="0.01"
            defaultValue={query.max ?? ""}
            placeholder="Max"
            aria-label="Maximum price"
            className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <button
          type="submit"
          className="h-9 w-full rounded-lg bg-secondary text-sm font-medium text-secondary-foreground transition-colors hover:bg-secondary/70"
        >
          Apply price
        </button>
      </form>

      {/* Rating */}
      <div className="space-y-2">
        <p className="text-sm font-semibold">Rating</p>
        {RATING_OPTIONS.map((rating) => (
          <Link
            key={rating}
            href={hrefWith(query, {
              minRating: query.minRating === rating ? undefined : rating,
              page: 1,
            })}
            aria-pressed={query.minRating === rating}
            className={cn(
              "flex items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors",
              query.minRating === rating
                ? "bg-primary/10 font-medium text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            <span>{rating}+ stars</span>
            <span className="text-xs opacity-70">★★★★★</span>
          </Link>
        ))}
      </div>

      {/* File type */}
      <div className="space-y-2">
        <p className="text-sm font-semibold">File type</p>
        <div className="flex flex-wrap gap-1.5">
          {FILE_TYPE_OPTIONS.map((option) => {
            const active = query.fileTypes.includes(option.value);
            return (
              <Link
                key={option.value}
                href={toggleFileTypeHref(query, option.value)}
                aria-pressed={active}
                title={`.${option.value} files`}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                  active
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                )}
              >
                {option.label}
              </Link>
            );
          })}
        </div>
      </div>

      <p className="border-t border-border pt-4 text-xs text-muted-foreground">
        <span className="font-semibold text-foreground">{total}</span> matching{" "}
        {total === 1 ? "product" : "products"}
      </p>
    </div>
  );
}

/* --------------------------------------------------- active filters + count */

export function ResultsBar({
  query,
  total,
  page,
  pageSize,
  categories,
}: {
  query: Query;
  total: number;
  page: number;
  pageSize: number;
  categories: CategoryChip[];
}) {
  const chips: { key: string; label: string; href: string }[] = [];
  if (query.q) chips.push({ key: "q", label: `“${query.q}”`, href: hrefWith(query, { q: undefined, page: 1 }) });
  if (query.category !== "all" && !query.scope?.category) {
    const name = categories.find((c) => c.slug === query.category)?.name ?? query.category;
    chips.push({ key: "category", label: name, href: hrefWith(query, { category: "all", page: 1 }) });
  }
  if (query.min != null || query.max != null) {
    const label =
      query.min != null && query.max != null
        ? `${formatPrice(query.min)} – ${formatPrice(query.max)}`
        : query.min != null
          ? `From ${formatPrice(query.min)}`
          : `Up to ${formatPrice(query.max ?? 0)}`;
    chips.push({ key: "price", label, href: hrefWith(query, { min: undefined, max: undefined, page: 1 }) });
  }
  if (query.minRating != null) {
    chips.push({ key: "rating", label: `${query.minRating}+ stars`, href: hrefWith(query, { minRating: undefined, page: 1 }) });
  }
  for (const type of query.fileTypes) {
    const label = FILE_TYPE_OPTIONS.find((o) => o.value === type)?.label ?? type;
    chips.push({ key: `ft-${type}`, label, href: toggleFileTypeHref(query, type) });
  }

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {total === 0 ? (
          "No results"
        ) : from > total ? (
          <>
            <span className="font-semibold text-foreground">{total}</span> {total === 1 ? "result" : "results"} · page {page} is
            past the last page
          </>
        ) : (
          <>
            Showing <span className="font-semibold text-foreground">{from}–{to}</span> of{" "}
            <span className="font-semibold text-foreground">{total}</span> {total === 1 ? "result" : "results"}
            {query.sort !== "relevance" && <> · {SORT_LABELS[query.sort]}</>}
          </>
        )}
      </p>
      {chips.length > 0 && hasActiveFilters(query) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {chips.map((chip) => (
            <Link
              key={chip.key}
              href={chip.href}
              aria-label={`Remove filter ${chip.label}`}
              className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/5 px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
            >
              {chip.label}
              <X className="h-3 w-3" aria-hidden />
            </Link>
          ))}
          <Link
            href={clearFiltersHref(query)}
            className="px-1.5 text-xs font-medium text-muted-foreground underline-offset-2 hover:text-primary hover:underline"
          >
            Clear all
          </Link>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------- pagination */

/** Page numbers to show: first, last, and a window around the current page. */
function pageWindow(page: number, totalPages: number): (number | "gap")[] {
  const pages = new Set([1, totalPages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= totalPages));
  if (page <= 3) [2, 3, 4].forEach((p) => p <= totalPages && pages.add(p));
  if (page >= totalPages - 2) [totalPages - 3, totalPages - 2, totalPages - 1].forEach((p) => p >= 1 && pages.add(p));
  const sorted = [...pages].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

export function Pagination({
  query,
  page,
  totalPages,
}: {
  query: Query;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;

  const base =
    "flex h-10 min-w-10 items-center justify-center rounded-xl border px-3 text-sm font-medium transition-all";
  const idle = "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-primary";
  const disabled = "pointer-events-none border-border bg-card text-muted-foreground/40";

  return (
    <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? (
        <Link href={hrefWith(query, { page: page - 1 })} rel="prev" className={cn(base, idle)} aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" />
        </Link>
      ) : (
        <span className={cn(base, disabled)} aria-hidden>
          <ChevronLeft className="h-4 w-4" />
        </span>
      )}
      {pageWindow(page, totalPages).map((item, i) =>
        item === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-sm text-muted-foreground" aria-hidden>
            …
          </span>
        ) : (
          <Link
            key={item}
            href={hrefWith(query, { page: item })}
            aria-current={item === page ? "page" : undefined}
            aria-label={`Page ${item}`}
            className={cn(
              base,
              item === page
                ? "border-primary bg-primary text-primary-foreground shadow-[0_8px_20px_-10px_hsl(var(--primary)/0.8)]"
                : idle
            )}
          >
            {item}
          </Link>
        )
      )}
      {page < totalPages ? (
        <Link href={hrefWith(query, { page: page + 1 })} rel="next" className={cn(base, idle)} aria-label="Next page">
          <ChevronRight className="h-4 w-4" />
        </Link>
      ) : (
        <span className={cn(base, disabled)} aria-hidden>
          <ChevronRight className="h-4 w-4" />
        </span>
      )}
    </nav>
  );
}
