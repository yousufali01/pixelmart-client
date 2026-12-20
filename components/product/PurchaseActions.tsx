"use client";

import Link from "next/link";
import { Lock, Zap } from "lucide-react";

import { AddToCartButton } from "@/components/product/AddToCartButton";
import { Button } from "@/components/ui/button";
import { BUYER_ONLY_MESSAGE, usePurchaseAccess } from "@/lib/purchase-access";
import type { Product } from "@/lib/types";

/** Buy now + Add to Cart, shown as disabled for seller and admin accounts. */
export function PurchaseActions({ product }: { product: Product }) {
  const { canPurchase, blockedRole } = usePurchaseAccess();

  if (!canPurchase) {
    return (
      <>
        <Button size="lg" className="w-full" disabled>
          <Lock className="h-4 w-4" />
          Buy now
        </Button>
        <p role="note" className="rounded-xl bg-muted/60 px-3 py-2.5 text-center text-xs text-muted-foreground">
          {BUYER_ONLY_MESSAGE} You&apos;re signed in as {blockedRole === "admin" ? "an admin" : "a seller"}.
        </p>
      </>
    );
  }

  return (
    <>
      <Button asChild size="lg" className="w-full">
        <Link href={`/checkout?product=${product.slug}`}>
          <Zap className="h-4 w-4" />
          Buy now
        </Link>
      </Button>
      <AddToCartButton product={product} />
    </>
  );
}
