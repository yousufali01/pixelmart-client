import Link from "next/link";
import { PackageSearch } from "lucide-react";

import {
  CategoryChips,
  FilterPanel,
  Pagination,
  ResultsBar,
  SearchBar,
  type CategoryChip,
} from "@/components/explore/ExploreFilters";
import { SortSelect } from "@/components/explore/SortSelect";
import { ProductCard } from "@/components/product/ProductCard";
import { EmptyState, ErrorState } from "@/components/shared/States";
import { getProducts } from "@/lib/api";
import { clearFiltersHref, exploreHref, hasActiveFilters, type ExploreQuery } from "@/lib/explore-query";

/**
 * Product catalog driven entirely by URL state: search, filters, sorting and
 * pagination are all resolved by the API (MongoDB), never by filtering here.
 * Used by /explore and /categories/[slug].
 */
export async function CatalogView({
  query,
  eyebrow,
  title,
  intro,
  categories,
  showCategoryChips = true,
  breadcrumb,
}: {
  query: ExploreQuery;
  eyebrow: string;
  title: string;
  /** Header sentence; receives the unfiltered-vs-filtered total. */
  intro: (total: number, filtered: boolean) => string;
  categories: CategoryChip[];
  showCategoryChips?: boolean;
  breadcrumb?: React.ReactNode;
}) {
  const result = await getProducts({
    q: query.q,
    category: query.category,
    sort: query.sort,
    min: query.min,
    max: query.max,
    minRating: query.minRating,
    fileTypes: query.fileTypes,
    page: query.page,
  });

  const items = result.ok ? result.data.items : [];
  const total = result.ok ? result.data.total : 0;
  const page = result.ok ? result.data.page : query.page;
  const pageSize = result.ok ? result.data.pageSize : 12;
  const totalPages = result.ok ? result.data.totalPages : 1;
  const pageOutOfRange = result.ok && items.length === 0 && total > 0 && page > totalPages;
  const filtered = hasActiveFilters(query);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Header */}
      <header className="max-w-2xl">
        {breadcrumb}
        <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          <span aria-hidden className="h-1.5 w-1.5 rounded-sm bg-mint" />
          {eyebrow}
        </span>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
          {result.ok ? intro(total, filtered) : "Every listing is reviewed by admins before publishing."}
        </p>
      </header>

      {/* Toolbar */}
      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchBar query={query} />
        <SortSelect />
      </div>

      {/* Categories */}
      {showCategoryChips && (
        <div className="mt-5">
          <CategoryChips query={query} categories={categories} />
        </div>
      )}

      {/* Body */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border border-border/70 bg-card p-5 shadow-card">
            <FilterPanel query={query} total={total} />
          </div>
        </aside>

        <div className="min-w-0">
          {/* Mobile filters */}
          <details className="mb-6 rounded-2xl border border-border/70 bg-card p-4 lg:hidden">
            <summary className="cursor-pointer list-none text-sm font-semibold">
              Filters & price
              {filtered && <span className="ml-2 text-xs font-medium text-primary">(active)</span>}
            </summary>
            <div className="mt-4">
              <FilterPanel query={query} total={total} />
            </div>
          </details>

          {result.ok && (
            <ResultsBar query={query} total={total} page={page} pageSize={pageSize} categories={categories} />
          )}

          {!result.ok ? (
            <ErrorState
              title="We couldn't load products"
              description={`${result.error} Please try again in a moment.`}
              action={
                <Link
                  href={exploreHref(query)}
                  className="inline-flex h-10 items-center rounded-xl border border-border bg-background px-5 text-sm font-medium transition-colors hover:border-primary/40 hover:text-primary"
                >
                  Try again
                </Link>
              }
            />
          ) : pageOutOfRange ? (
            <EmptyState
              icon={PackageSearch}
              title="This page is empty"
              description={`There ${totalPages === 1 ? "is only 1 page" : `are only ${totalPages} pages`} of results.`}
              action={
                <Link
                  href={exploreHref(query, { page: totalPages })}
                  className="inline-flex h-10 items-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Go to last page
                </Link>
              }
            />
          ) : items.length === 0 ? (
            <EmptyState
              icon={PackageSearch}
              title={filtered ? "No products match your filters" : "No products yet"}
              description={
                filtered
                  ? "Try a different search term, a wider price range, a lower rating or another file type."
                  : "Approved products will appear here as soon as creators publish them."
              }
              action={
                filtered ? (
                  <Link
                    href={clearFiltersHref(query)}
                    className="inline-flex h-10 items-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    Clear all filters
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((product) => (
                  <ProductCard key={product.id ?? product.slug} product={product} className="h-full" />
                ))}
              </div>
              <Pagination query={query} page={page} totalPages={totalPages} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
