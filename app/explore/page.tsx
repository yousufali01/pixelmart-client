import type { Metadata } from "next";
import Link from "next/link";
import { PackageSearch } from "lucide-react";

import {
  CategoryChips,
  FilterPanel,
  Pagination,
  SearchBar,
} from "@/components/explore/ExploreFilters";
import { SortSelect } from "@/components/explore/SortSelect";
import { ProductCard } from "@/components/product/ProductCard";
import { EmptyState } from "@/components/shared/States";
import { getProducts } from "@/lib/api";
import type { CategoryId, SortKey } from "@/lib/types";

export const metadata: Metadata = {
  title: "Explore Products",
  description:
    "Browse verified UI kits, Next.js templates, design systems, 3D assets, and illustrations on PixelMart.",
};

interface SearchParams {
  q?: string;
  category?: string;
  sort?: string;
  min?: string;
  max?: string;
  rating?: string;
  page?: string;
}

const parseNumber = (value?: string) => {
  if (value == null || value === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
};

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;

  const query = {
    q: sp.q?.trim() || undefined,
    category: (sp.category as CategoryId) || "all",
    sort: (sp.sort as SortKey) || "featured",
    min: parseNumber(sp.min),
    max: parseNumber(sp.max),
    rating: parseNumber(sp.rating),
    page: Math.max(1, parseNumber(sp.page) ?? 1),
  };

  const { items, total, page, pageSize } = await getProducts(query);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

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
          {total} verified digital {total === 1 ? "product" : "products"} — every listing reviewed
          by admins before publishing.
        </p>
      </header>

      {/* Toolbar */}
      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchBar query={query} />
        <SortSelect />
      </div>

      {/* Categories */}
      <div className="mt-5">
        <CategoryChips query={query} />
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

          {items.length === 0 ? (
            <EmptyState
              icon={PackageSearch}
              title="No products match your filters"
              description="Try a different search term, category, or price range."
              action={
                <Link
                  href="/explore"
                  className="inline-flex h-10 items-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Clear all filters
                </Link>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((product) => (
                  <ProductCard key={product.slug} product={product} className="h-full" />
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
