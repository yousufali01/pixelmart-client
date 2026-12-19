import Link from "next/link";
import { BadgeCheck, TrendingUp } from "lucide-react";

import { Avatar } from "@/components/product/Avatar";
import { ProductArt } from "@/components/product/ProductArt";
import { RatingStars } from "@/components/product/RatingStars";
import { Button } from "@/components/ui/button";
import { CATEGORIES, MOCK_CREATORS } from "@/lib/data";
import { formatCompact, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Creator, Product } from "@/lib/types";

export function findCreator(username: string): Creator | undefined {
  return MOCK_CREATORS.find((c) => c.username === username);
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase() || "PM";
}

export function categoryName(id: Product["category"]): string {
  const known = CATEGORIES.find((c) => c.id === id)?.name;
  if (known) return known;
  if (!id) return "Digital Product";
  // Backend categories outside the built-in list: humanize the slug.
  return id.replace(/-/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
}

interface ProductCardProps {
  product: Product;
  creator?: Creator;
  className?: string;
}

export function ProductCard({ product, creator, className }: ProductCardProps) {
  const c = creator ?? findCreator(product.creator);

  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/30 hover:shadow-card-hover",
        className
      )}
    >
      <Link href={`/product/${product.slug}`} aria-label={`${product.title} details`} className="block">
        <ProductArt
          category={product.category}
          imageUrl={product.thumbnailUrl}
          alt={product.title}
          label={product.originalPrice ? "Sale" : product.trending ? "Trending" : undefined}
          className="transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
            {categoryName(product.category)}
          </span>
          {product.trending && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-mint">
              <TrendingUp className="h-3 w-3" />
              {formatCompact(product.sales)} sold
            </span>
          )}
        </div>

        <h3 className="font-display text-base font-semibold leading-snug transition-colors group-hover:text-primary sm:text-lg">
          <Link href={`/product/${product.slug}`}>{product.title}</Link>
        </h3>
        <p className="line-clamp-1 text-sm text-muted-foreground">{product.subtitle}</p>

        {(c || product.creator) && (
          <div className="mt-auto flex min-w-0 items-center gap-2 pt-1">
            <Avatar
              initials={c?.initials ?? initialsOf(product.creator)}
              tone={c?.tone ?? "violet"}
              className="h-6 w-6 shrink-0 text-[10px]"
            />
            <span className="truncate text-xs font-medium text-muted-foreground">{c?.name ?? product.creator}</span>
            {c?.verified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-primary" aria-label="Verified creator" />}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-border/70 pt-3">
          <span className="flex items-center gap-1.5">
            <RatingStars rating={product.rating} />
            <span className="text-xs text-muted-foreground">
              {product.rating} ({product.reviews})
            </span>
          </span>
          <span className="flex items-baseline gap-1.5">
            {product.originalPrice && (
              <span className="text-xs text-muted-foreground line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
            <span className="font-display text-lg font-bold text-foreground">
              {formatPrice(product.price)}
            </span>
          </span>
        </div>

        <Button asChild variant="outline" size="sm" className="mt-1 w-full">
          <Link href={`/product/${product.slug}`}>View Details</Link>
        </Button>
      </div>
    </article>
  );
}
