import type { Metadata } from "next";

import { CatalogView } from "@/components/explore/CatalogView";
import type { CategoryChip } from "@/components/explore/ExploreFilters";
import { getCategories } from "@/lib/api";
import { CATEGORIES } from "@/lib/data";
import { parseExploreQuery, type ExploreSearchParams } from "@/lib/explore-query";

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
  const categoriesResult = await getCategories();

  // Live categories from the API; the built-in navigation labels (same slugs as the
  // backend seed) are only used to keep the chips usable if that request fails.
  const categories: CategoryChip[] =
    categoriesResult.ok && categoriesResult.data.length > 0
      ? categoriesResult.data.map((c) => ({ slug: c.slug, name: c.name }))
      : CATEGORIES.map((c) => ({ slug: c.id, name: c.name }));

  return (
    <CatalogView
      query={query}
      eyebrow="Marketplace"
      title="Explore Products"
      categories={categories}
      intro={(total, filtered) =>
        filtered
          ? `${total} ${total === 1 ? "product matches" : "products match"} your search — every listing reviewed by admins before publishing.`
          : `${total} verified digital ${total === 1 ? "product" : "products"} — every listing reviewed by admins before publishing.`
      }
    />
  );
}
