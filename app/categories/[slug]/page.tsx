import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { CatalogView } from "@/components/explore/CatalogView";
import { getCategories } from "@/lib/api";
import { CATEGORIES } from "@/lib/data";
import { parseExploreQuery, type ExploreSearchParams } from "@/lib/explore-query";

type Params = Promise<{ slug: string }>;

async function findCategory(slug: string) {
  const key = decodeURIComponent(slug).toLowerCase();
  const result = await getCategories();
  if (result.ok) {
    const live = result.data.find((c) => c.slug === key);
    // A loaded category list without this slug means the category doesn't exist.
    return { category: live ? { slug: live.slug, name: live.name, description: live.description } : null, live: true };
  }
  // API down: fall back to the built-in labels so the page can still render its error state.
  const local = CATEGORIES.find((c) => c.id === key);
  return { category: local ? { slug: local.id, name: local.name, description: undefined } : { slug: key, name: key, description: undefined }, live: false };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { category } = await findCategory((await params).slug);
  if (!category) return { title: "Category not found" };
  return {
    title: `${category.name} — Categories`,
    description: category.description || `Browse verified ${category.name} on PixelMart.`,
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Promise<ExploreSearchParams>;
}) {
  const { category } = await findCategory((await params).slug);
  if (!category) notFound();

  const query = parseExploreQuery(await searchParams, {
    path: `/categories/${encodeURIComponent(category.slug)}`,
    category: category.slug,
  });

  return (
    <CatalogView
      query={query}
      eyebrow="Category"
      title={category.name}
      categories={[]}
      showCategoryChips={false}
      breadcrumb={
        <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1 text-xs text-muted-foreground">
          <Link href="/categories" className="hover:text-primary">
            Categories
          </Link>
          <ChevronRight className="h-3 w-3" aria-hidden />
          <span className="text-foreground">{category.name}</span>
        </nav>
      }
      intro={(total, filtered) =>
        filtered
          ? `${total} ${total === 1 ? "product matches" : "products match"} your search in ${category.name}.`
          : category.description
            ? `${category.description} · ${total} verified ${total === 1 ? "product" : "products"}.`
            : `${total} verified ${total === 1 ? "product" : "products"} in ${category.name}.`
      }
    />
  );
}
