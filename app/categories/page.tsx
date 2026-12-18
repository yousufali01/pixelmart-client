import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { CategoryIcon } from "@/components/product/CategoryIcon";
import { MotionSection } from "@/components/shared/MotionSection";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { EmptyState, ErrorState } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { getCategoryCards, getProducts } from "@/lib/api";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "Categories",
  description:
    "Browse every PixelMart category: UI kits, design systems, code templates, Next.js starters, 3D assets, and illustrations.",
};

export default async function CategoriesPage() {
  // The 50 cheapest approved products: a category's first appearance here is its true
  // minimum price (categories with no product in this set simply omit the "From" line).
  const [categoriesResult, cheapest] = await Promise.all([
    getCategoryCards(),
    getProducts({ sort: "price-asc", limit: 50 }),
  ]);
  const categories = categoriesResult.ok ? categoriesResult.data : [];
  const fromPrice = new Map<string, number>();
  if (cheapest.ok) {
    for (const p of cheapest.data.items) {
      if (!fromPrice.has(p.category)) fromPrice.set(p.category, p.price);
    }
  }
  const total = cheapest.ok
    ? cheapest.data.total
    : categories.reduce((sum, c) => sum + c.productCount, 0);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="max-w-2xl">
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          Marketplace
        </span>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Categories
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          {categoriesResult.ok
            ? `${total} verified products across ${categories.length} curated categories — each one reviewed by admins before publishing.`
            : "Curated categories — each one reviewed by admins before publishing."}
        </p>
      </header>

      {!categoriesResult.ok ? (
        <div className="mt-10">
          <ErrorState
            title="We couldn't load categories"
            description={`${categoriesResult.error} Please try again in a moment.`}
            action={
              <Button asChild variant="outline">
                <Link href="/categories">Try again</Link>
              </Button>
            }
          />
        </div>
      ) : categories.length === 0 ? (
        <div className="mt-10">
          <EmptyState title="No categories yet" description="Categories will appear here once an admin creates them." />
        </div>
      ) : (
      <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category, i) => {
          const count = category.productCount;
          const from = fromPrice.get(category.slug);

          return (
            <MotionSection key={category.slug} as="div" delay={i * 0.05} y={14} className="h-full">
              <Link
                href={`/explore?category=${encodeURIComponent(category.slug)}`}
                className="group flex h-full flex-col rounded-2xl border border-border/70 bg-card p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-card-hover"
              >
                <div className="flex items-start justify-between">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-navy text-white shadow-lg shadow-primary/25">
                    <CategoryIcon name={category.icon} className="h-6 w-6" />
                  </span>
                  <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
                    {count} {count === 1 ? "product" : "products"}
                  </span>
                </div>

                <h2 className="mt-5 font-display text-lg font-semibold">{category.name}</h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {category.description}
                </p>

                <span className="mt-5 flex items-center justify-between border-t border-border/70 pt-4 text-sm">
                  <span className="text-muted-foreground">
                    {from != null && (
                      <>
                        From <span className="font-semibold text-foreground">{formatPrice(from)}</span>
                      </>
                    )}
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-primary">
                    Browse
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </span>
              </Link>
            </MotionSection>
          );
        })}
      </div>
      )}

      <MotionSection className="mt-16">
        <SectionHeading
          eyebrow="Not sure where to start?"
          title="Explore everything"
          description="Filter by price, rating, and category — or let the AI Asset Finder narrow it down for you."
          action={
            <Button asChild size="lg">
              <Link href="/explore">
                View all products
                <ArrowRight />
              </Link>
            </Button>
          }
        />
      </MotionSection>
    </div>
  );
}
