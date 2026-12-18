import type { Metadata } from "next";
import Link from "next/link";
import { PackageSearch } from "lucide-react";

import {
  CategoryChips,
  FilterPanel,
  Pagination,
  SearchBar,
  type CategoryChip,
} from "@/components/explore/ExploreFilters";
import { SortSelect } from "@/components/explore/SortSelect";
import { ProductCard } from "@/components/product/ProductCard";
import { EmptyState, ErrorState } from "@/components/shared/States";
import { getCategories, getProducts } from "@/lib/api";
import { CATEGORIES } from "@/lib/data";
import {
  exploreHref,
  parseExploreQuery,
  type ExploreSearchParams,
} from "@/lib/explore-query";

export const metadata: Metadata = {
  title: "Explore Products",
  description:
    "Browse verified UI kits, Next.js templates, design systems, 3D assets, and illustrations on PixelMart.",
};

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<ExploreSearchParams>;
}) {
  const query = parseExploreQuery(await searchParams);

  const [result, categoriesResult] = await Promise.all([
    getProducts({
      q: query.q,
      category: query.category,
      sort: query.sort,
      min: query.min,
      max: query.max,
      minRating: query.minRating,
      page: query.page,
    }),
    getCategories(),
  ]);

  // Live categories from the API; the built-in navigation labels (same slugs as the
  // backend seed) are only used to keep the chips usable if that request fails.
  const categories: CategoryChip[] =
    categoriesResult.ok && categoriesResult.data.length > 0
      ? categoriesResult.data.map((c) => ({ slug: c.slug, name: c.name }))
      : CATEGORIES.map((c) => ({ slug: c.id, name: c.name }));

  const items = result.ok ? result.data.items : [];
  const total = result.ok ? result.data.total : 0;
  const page = result.ok ? result.data.page : query.page;
  const totalPages = result.ok ? result.data.totalPages : 1;
  const pageOutOfRange = result.ok && items.length === 0 && total > 0 && page > totalPages;
  const hasActiveFilters =
    Boolean(query.q) ||
    query.category !== "all" ||
    query.min != null ||
    query.max != null ||
    query.minRating != null;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Header */}
      <header className="max-w-2xl">
        <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          <span aria-hidden className="h-1.5 w-1.5 rounded-sm bg-mint" />
          Marketplace
        </span>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Explore Products
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
          {result.ok
            ? `${total} verified digital ${total === 1 ? "product" : "products"} — every listing reviewed by admins before publishing.`
            : "Every listing is reviewed by admins before publishing."}
        </p>
      </header>

      {/* Toolbar */}
      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchBar query={query} />
        <SortSelect />
      </div>

      {/* Categories */}
      <div className="mt-5">
        <CategoryChips query={query} categories={categories} />
      </div>

      {/* Body */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border border-border/70 bg-card p-5 shadow-card">
            <FilterPanel query={query} total={total} />
          </div>
        </aside>

        <div>
          {/* Mobile filters */}
          <details className="mb-6 rounded-2xl border border-border/70 bg-card p-4 lg:hidden">
            <summary className="cursor-pointer list-none text-sm font-semibold">
              Filters & price
            </summary>
            <div className="mt-4">
              <FilterPanel query={query} total={total} />
            </div>
          </details>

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
              description={`There are only ${totalPages} ${totalPages === 1 ? "page" : "pages"} of results.`}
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
              title={hasActiveFilters ? "No products match your filters" : "No products yet"}
              description={
                hasActiveFilters
                  ? "Try a different search term, category, or price range."
                  : "Approved products will appear here as soon as creators publish them."
              }
              action={
                hasActiveFilters ? (
                  <Link
                    href="/explore"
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
