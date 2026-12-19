import Link from "next/link";
import { ArrowRight, ArrowUpRight, BadgeCheck } from "lucide-react";

import { ProductArt } from "@/components/product/ProductArt";
import { RatingStars } from "@/components/product/RatingStars";
import { MotionSection } from "@/components/shared/MotionSection";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Button } from "@/components/ui/button";
import { CATEGORIES } from "@/lib/data";
import { formatCompact, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/types";

function categoryLabel(id: Product["category"]): string {
  return CATEGORIES.find((c) => c.id === id)?.name ?? id.replace(/-/g, " ");
}

function sellerInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function ProductSection({
  eyebrow,
  title,
  description,
  products,
  viewAllHref = "/explore",
  viewAllLabel = "View all products",
}: {
  eyebrow: string;
  title: string;
  description: string;
  products: Product[];
  viewAllHref?: string;
  viewAllLabel?: string;
}) {
  const featured = products.slice(0, 6);

  return (
    <MotionSection className="mx-auto w-full max-w-7xl px-4 sm:px-6">
      <SectionHeading
        eyebrow={eyebrow}
        title={title}
        description={description}
        action={
          <Button asChild variant="outline" size="sm">
            <Link href={viewAllHref}>
              {viewAllLabel}
              <ArrowRight />
            </Link>
          </Button>
        }
      />

      {featured.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-16 text-center text-sm text-muted-foreground">
          No featured products are available right now.{" "}
          <Link href={viewAllHref} className="font-semibold text-primary hover:underline">
            Browse all products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {featured.map((product, i) => {
            const hasDiscount =
              product.originalPrice != null && product.originalPrice > product.price;
            const discount = hasDiscount
              ? Math.round((1 - product.price / product.originalPrice!) * 100)
              : 0;
            const seller = product.creator || "PixelMart Creator";

            return (
              <MotionSection
                key={product.id ?? product.slug}
                as="div"
                delay={i * 0.06}
                y={14}
                className="h-full"
              >
                <Link
                  href={`/product/${product.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/30 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {/* Preview */}
                  <div className="relative overflow-hidden">
                    <ProductArt
                      category={product.category}
                      imageUrl={product.thumbnailUrl}
                      alt={product.title}
                      shape="block"
                      className="rounded-none transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy/45 via-transparent to-transparent opacity-70 transition-opacity duration-300 group-hover:opacity-90"
                    />
                    <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-2">
                      {hasDiscount && discount > 0 && (
                        <span className="rounded-full bg-mint px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-navy shadow-sm">
                          -{discount}%
                        </span>
                      )}
                      {product.trending && (
                        <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
                          Trending
                        </span>
                      )}
                    </div>
                    <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur-sm">
                      {categoryLabel(product.category)}
                    </span>
                  </div>

                  {/* Body */}
                  <div className="flex flex-1 flex-col gap-2.5 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-lg font-semibold leading-snug tracking-tight transition-colors group-hover:text-primary">
                        {product.title}
                      </h3>
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border/70 bg-background text-muted-foreground transition-all duration-300 group-hover:border-transparent group-hover:bg-primary group-hover:text-primary-foreground">
                        <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>

                    {product.subtitle && (
                      <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                        {product.subtitle}
                      </p>
                    )}

                    {/* Seller */}
                    <div className="mt-1 flex items-center gap-2">
                      <span
                        aria-hidden
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary"
                      >
                        {sellerInitials(seller)}
                      </span>
                      <span className="truncate text-xs font-medium text-muted-foreground">
                        {seller}
                      </span>
                      <BadgeCheck
                        className="h-3.5 w-3.5 shrink-0 text-primary"
                        aria-label="Verified seller"
                      />
                      {product.sales > 0 && (
                        <span className="ml-auto shrink-0 text-[11px] font-medium text-muted-foreground">
                          {formatCompact(product.sales)} sold
                        </span>
                      )}
                    </div>

                    {/* Rating + price */}
                    <div className="mt-auto flex items-end justify-between gap-3 border-t border-border/70 pt-3.5">
                      <span className="flex flex-col gap-1">
                        <span className="flex items-center gap-1.5">
                          <RatingStars rating={product.rating} size={13} />
                          <span className="text-xs font-semibold text-foreground">
                            {product.rating.toFixed(1)}
                          </span>
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {product.reviews} {product.reviews === 1 ? "review" : "reviews"}
                        </span>
                      </span>

                      <span className="flex flex-col items-end">
                        {hasDiscount && (
                          <span className="text-xs text-muted-foreground line-through">
                            {formatPrice(product.originalPrice!)}
                          </span>
                        )}
                        <span
                          className={cn(
                            "font-display text-xl font-bold",
                            hasDiscount ? "text-primary" : "text-foreground"
                          )}
                        >
                          {formatPrice(product.price)}
                        </span>
                      </span>
                    </div>

                    <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary opacity-80 transition-opacity group-hover:opacity-100">
                      View Details
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              </MotionSection>
            );
          })}
        </div>
      )}
    </MotionSection>
  );
}
