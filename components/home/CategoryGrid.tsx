import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { CategoryIcon } from "@/components/product/CategoryIcon";
import { ProductArt } from "@/components/product/ProductArt";
import { MotionSection } from "@/components/shared/MotionSection";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Button } from "@/components/ui/button";
import { getCategoryCards, getCategoryImage, type CategoryCard } from "@/lib/api";
import { cn } from "@/lib/utils";

const MAX_CARDS = 6;

const ACCENTS = [
  {
    icon: "bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground",
    glow: "from-primary/20 via-primary/5",
    ring: "group-hover:border-primary/40",
  },
  {
    icon: "bg-navy/10 text-navy dark:bg-primary/15 dark:text-primary group-hover:bg-navy group-hover:text-white dark:group-hover:bg-primary dark:group-hover:text-primary-foreground",
    glow: "from-navy/20 via-navy/5 dark:from-primary/20",
    ring: "group-hover:border-navy/40 dark:group-hover:border-primary/40",
  },
  {
    icon: "bg-mint/20 text-[hsl(var(--mint-strong))] dark:bg-mint/15 dark:text-mint group-hover:bg-mint group-hover:text-navy",
    glow: "from-mint/25 via-mint/5",
    ring: "group-hover:border-mint/50",
  },
] as const;

export async function CategoryGrid() {
  const result = await getCategoryCards();
  // Live categories only (most products first); errors and empty results get their own states.
  const cards: (Omit<CategoryCard, "productCount"> & { productCount: number | null })[] = result.ok
    ? [...result.data].sort((a, b) => b.productCount - a.productCount).slice(0, MAX_CARDS)
    : [];
  // Real product imagery for just the cards on screen.
  const images = await Promise.all(cards.map((c) => getCategoryImage(c.slug)));

  return (
    <MotionSection className="mx-auto w-full max-w-7xl px-4 sm:px-6">
      <SectionHeading
        eyebrow="Browse by category"
        title="Find your next shortcut"
        description="Curated categories, each reviewed for quality before it goes live."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/categories">
              All categories
              <ArrowRight />
            </Link>
          </Button>
        }
      />

      {cards.length === 0 && (
        <p
          role={result.ok ? undefined : "alert"}
          className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground"
        >
          {result.ok ? "No categories are available yet." : "Categories couldn't be loaded right now. Please refresh to try again."}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        {cards.map((category, i) => {
          const count = category.productCount;
          const accent = ACCENTS[i % ACCENTS.length];
          return (
            <MotionSection
              key={category.slug}
              as="div"
              delay={i * 0.05}
              y={14}
              className="h-full"
            >
              <Link
                href={`/explore?category=${encodeURIComponent(category.slug)}`}
                className={cn(
                  "group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover sm:p-7",
                  accent.ring
                )}
              >
                {/* corner glow */}
                <span
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-gradient-to-bl to-transparent opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100",
                    accent.glow
                  )}
                />
                {/* subtle dot grid */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:radial-gradient(hsl(var(--border))_1px,transparent_1px)] [background-size:18px_18px] [mask-image:linear-gradient(to_bottom_left,black,transparent_65%)]"
                />

                <ProductArt
                  category={category.slug}
                  imageUrl={images[i]}
                  alt={`${category.name} preview`}
                  shape="block"
                  className="relative mb-5 aspect-[16/9]"
                />

                <div className="relative flex items-start justify-between gap-4">
                  <span
                    className={cn(
                      "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-all duration-300 group-hover:scale-105 group-hover:shadow-lg",
                      accent.icon
                    )}
                  >
                    <CategoryIcon name={category.icon} className="h-6 w-6" />
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="font-display text-xs font-semibold tabular-nums text-muted-foreground/60">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border/70 bg-background text-muted-foreground transition-all duration-300 group-hover:border-transparent group-hover:bg-primary group-hover:text-primary-foreground">
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </span>
                </div>

                <div className="relative mt-5 flex-1">
                  <h3 className="font-display text-lg font-semibold tracking-tight transition-colors group-hover:text-primary sm:text-xl">
                    {category.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {category.description}
                  </p>
                </div>

                <div className="relative mt-5 flex items-center justify-between border-t border-border/60 pt-4">
                  <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                    {count != null ? `${count} ${count === 1 ? "product" : "products"}` : "Browse"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors group-hover:text-foreground">
                    Explore
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            </MotionSection>
          );
        })}
      </div>
    </MotionSection>
  );
}
