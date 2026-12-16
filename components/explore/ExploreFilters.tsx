import Link from "next/link";
import { Search, SlidersHorizontal, X } from "lucide-react";

import { CATEGORIES } from "@/lib/data";
import { cn } from "@/lib/utils";
import type { CategoryId, ProductQuery } from "@/lib/types";

type Query = Pick<ProductQuery, "q" | "category" | "sort" | "min" | "max" | "rating" | "page">;

function hrefWith(query: Query, patch: Partial<Query>): string {
  const merged = { ...query, ...patch };
  const params = new URLSearchParams();
  if (merged.q) params.set("q", merged.q);
  if (merged.category && merged.category !== "all") params.set("category", merged.category);
  if (merged.sort && merged.sort !== "featured") params.set("sort", merged.sort);
  if (merged.min != null) params.set("min", String(merged.min));
  if (merged.max != null) params.set("max", String(merged.max));
  if (merged.rating) params.set("rating", String(merged.rating));
  if (merged.page && merged.page > 1) params.set("page", String(merged.page));
  return `/explore${params.size ? `?${params}` : ""}`;
}

/* --------------------------------------------------------------- search bar */

export function SearchBar({ query }: { query: Query }) {
  return (
    <form action="/explore" method="GET" className="relative w-full sm:max-w-md">
      {query.category && query.category !== "all" && (
        <input type="hidden" name="category" value={query.category} />
      )}
      {query.sort && query.sort !== "featured" && (
        <input type="hidden" name="sort" value={query.sort} />
      )}
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        type="search"
        name="q"
        defaultValue={query.q ?? ""}
        placeholder="Search products, creators, tags…"
        aria-label="Search products"
        className="h-10 w-full rounded-xl border border-input bg-background pl-10 pr-4 text-sm shadow-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
      />
    </form>
  );
}

/* ----------------------------------------------------------- category chips */

export function CategoryChips({ query }: { query: Query }) {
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
      {CATEGORIES.map((category) => (
        <Link
          key={category.id}
          href={hrefWith(query, { category: category.id as CategoryId, page: 1 })}
          className={cn(
            "shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-all",
            active === category.id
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
    (query.min != null || query.max != null || query.rating != null) || false;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-wide">
          <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden />
          Filters
        </h3>
        {hasFilters && (
          <Link
            href={hrefWith(query, { min: undefined, max: undefined, rating: undefined, page: 1 })}
            className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary"
          >
            <X className="h-3 w-3" />
            Clear
          </Link>
        )}
      </div>

      {/* Price */}
      <form action="/explore" method="GET" className="space-y-3">
        {query.q && <input type="hidden" name="q" value={query.q} />}
        {query.category && query.category !== "all" && (
          <input type="hidden" name="category" value={query.category} />
        )}
        {query.sort && query.sort !== "featured" && (
          <input type="hidden" name="sort" value={query.sort} />
        )}
        {query.rating && <input type="hidden" name="rating" value={query.rating} />}
        <p className="text-sm font-semibold">Price range</p>
        <div className="flex items-center gap-2">
          <input
            type="number"
            name="min"
            min={0}
            defaultValue={query.min ?? ""}
            placeholder="Min"
            aria-label="Minimum price"
            className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <span className="text-muted-foreground">–</span>
          <input
            type="number"
            name="max"
            min={0}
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
        {[4.5, 4, 3.5].map((rating) => (
          <Link
            key={rating}
            href={hrefWith(query, { rating: query.rating === rating ? undefined : rating, page: 1 })}
            className={cn(
              "flex items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors",
              query.rating === rating
                ? "bg-primary/10 font-medium text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            <span>{rating}+ stars</span>
            <span className="text-xs opacity-70">★★★★★</span>
          </Link>
        ))}
      </div>

      <p className="border-t border-border pt-4 text-xs text-muted-foreground">
        Showing <span className="font-semibold text-foreground">{total}</span> matching products
      </p>
    </div>
  );
}

/* -------------------------------------------------------------- pagination */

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

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2">
      {Array.from({ length: totalPages }).map((_, i) => {
        const pageNum = i + 1;
        const active = pageNum === page;
        return (
          <Link
            key={pageNum}
            href={hrefWith(query, { page: pageNum > 1 ? pageNum : undefined })}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 min-w-10 items-center justify-center rounded-xl border px-3 text-sm font-medium transition-all",
              active
                ? "border-primary bg-primary text-primary-foreground shadow-[0_8px_20px_-10px_hsl(var(--primary)/0.8)]"
                : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-primary"
            )}
          >
            {pageNum}
          </Link>
        );
      })}
    </nav>
  );
}
