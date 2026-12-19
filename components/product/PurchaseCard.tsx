import Link from "next/link";
import { BadgeCheck, Bolt, ShieldCheck, Zap } from "lucide-react";

import { AddToCartButton } from "@/components/product/AddToCartButton";
import { Avatar } from "@/components/product/Avatar";
import { RatingStars } from "@/components/product/RatingStars";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCompact, formatPrice } from "@/lib/format";
import type { Creator, Product } from "@/lib/types";

export function PurchaseCard({ product, creator }: { product: Product; creator?: Creator }) {
  const discount =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round((1 - product.price / product.originalPrice) * 100)
      : null;

  return (
    <div className="sticky top-24 space-y-5 rounded-2xl border border-border/70 bg-card p-6 shadow-card">
      {/* Price */}
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-display text-4xl font-bold tracking-tight">
              {formatPrice(product.price)}
            </span>
            {discount && (
              <Badge variant="mint" className="mb-1.5">
                -{discount}%
              </Badge>
            )}
          </div>
          {product.originalPrice && (
            <p className="mt-0.5 text-sm text-muted-foreground line-through">
              {formatPrice(product.originalPrice)}
            </p>
          )}
        </div>
        <span className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-mint/15 px-2.5 py-1 text-xs font-semibold text-[hsl(var(--mint-strong))] dark:text-mint">
          <Bolt className="h-3.5 w-3.5" />
          Instant
        </span>
      </div>

      <div className="flex flex-col gap-2.5">
        <Button asChild size="lg" className="w-full">
          <Link href={`/checkout?product=${product.slug}`}>
            <Zap className="h-4 w-4" />
            Buy now
          </Link>
        </Button>
        <AddToCartButton product={product} />
        <Button asChild variant="ghost" size="sm" className="w-full text-muted-foreground">
          <Link href="/contact">Contact creator</Link>
        </Button>
      </div>

      <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5 text-mint" />
        Secure Stripe checkout · buyer protection
      </p>

      {/* Includes */}
      <div className="space-y-2 border-t border-border pt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          This purchase includes
        </p>
        <ul className="space-y-1.5">
          {product.includes.slice(0, 3).map((item) => (
            <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
              <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-sm bg-primary" />
              {item}
            </li>
          ))}
          {product.includes.length > 3 && (
            <li className="pl-3.5 text-xs font-medium text-primary">
              + {product.includes.length - 3} more
            </li>
          )}
        </ul>
      </div>

      {/* Seller */}
      {product.creator && (
        <div className="flex items-center gap-3 border-t border-border pt-4">
          <Avatar
            initials={creator?.initials ?? product.creator.slice(0, 2).toUpperCase()}
            tone={creator?.tone ?? "violet"}
            className="h-11 w-11"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">Sold by</p>
            <p className="flex items-center gap-1 text-sm font-semibold">
              <span className="truncate">{product.creator}</span>
              {creator?.verified && (
                <BadgeCheck className="h-4 w-4 shrink-0 text-primary" aria-label="Verified" />
              )}
            </p>
          </div>
          {product.sellerId && (
            <Link
              href={`/sellers/${product.sellerId}`}
              className="text-xs font-semibold text-primary hover:underline"
            >
              View profile
            </Link>
          )}
        </div>
      )}

      {/* Rating */}
      <div className="flex items-center justify-between border-t border-border pt-4 text-sm">
        <span className="flex items-center gap-2">
          <RatingStars rating={product.rating} size={15} />
          <span className="font-semibold">{product.rating}</span>
        </span>
        <span className="text-muted-foreground">{product.reviews} reviews</span>
      </div>
    </div>
  );
}
