import Link from "next/link";

import { ProductThumb } from "@/components/product/ProductArt";
import { RatingStars } from "@/components/product/RatingStars";
import { formatCompact, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/types";
import { categoryName } from "@/components/product/ProductCard";

interface TrendingCardProps {
  product: Product;
  rank: number;
  className?: string;
}

/** Compact ranked card for the horizontal "Trending Now" rail. */
export function TrendingCard({ product, rank, className }: TrendingCardProps) {
  return (
    <Link
      href={`/product/${product.slug}`}
      className={cn(
        "group relative flex w-[270px] shrink-0 snap-start flex-col gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-card-hover sm:w-[300px]",
        className
      )}
    >
      <span
        aria-hidden
        className="absolute -top-2.5 left-4 rounded-full bg-navy px-2.5 py-0.5 font-display text-xs font-bold text-white shadow-lg"
      >
        #{rank}
      </span>

      <div className="flex items-start gap-3 pt-1.5">
        <span className="overflow-hidden rounded-xl">
          <ProductThumb
            category={product.category}
            imageUrl={product.thumbnailUrl}
            alt={product.title}
            className="h-16 w-16 transition-transform duration-300 group-hover:scale-105"
          />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
            {categoryName(product.category)}
          </p>
          <h3 className="mt-0.5 line-clamp-2 font-display text-sm font-semibold leading-snug transition-colors group-hover:text-primary">
            {product.title}
          </h3>
          <p className="mt-1 truncate text-xs font-medium text-foreground/80">
            {product.creator}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {formatCompact(product.sales)} sales · {product.reviews} reviews
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-border/70 pt-2.5">
        <span className="flex items-center gap-1.5">
          <RatingStars rating={product.rating} size={12} />
          <span className="text-xs text-muted-foreground">{product.rating}</span>
        </span>
        <span className="flex items-baseline gap-1.5">
          {product.originalPrice && product.originalPrice > product.price && (
            <span className="text-xs text-muted-foreground line-through">
              {formatPrice(product.originalPrice)}
            </span>
          )}
          <span className="font-display text-base font-bold">{formatPrice(product.price)}</span>
        </span>
      </div>
    </Link>
  );
}
