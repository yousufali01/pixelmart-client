"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";

import { ProductThumb } from "@/components/product/ProductArt";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { getCartItemMaxQuantity, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { BUYER_ONLY_MESSAGE, usePurchaseAccess } from "@/lib/purchase-access";

interface CartDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CartDrawer({ open, onOpenChange }: CartDrawerProps) {
  const { items, total, count, updateQuantity, removeItem } = useCart();
  const { canPurchase } = usePurchaseAccess();
  const close = React.useCallback(() => onOpenChange(false), [onOpenChange]);
  const hasStockIssue = items.some(
    (item) => item.stock !== undefined && item.stock !== null && item.stock <= 0
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
        aria-describedby="cart-drawer-description"
      >
        <SheetHeader className="border-b border-border px-5 py-4 pr-14 text-left sm:px-6">
          <SheetTitle className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" aria-hidden />
            Your Cart
          </SheetTitle>
          <SheetDescription id="cart-drawer-description">
            {count === 0
              ? "No items yet"
              : `${count} item${count === 1 ? "" : "s"} in your cart`}
          </SheetDescription>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ShoppingBag className="h-6 w-6" aria-hidden />
            </span>
            <div className="space-y-1">
              <p className="font-display text-base font-semibold">Your cart is empty</p>
              <p className="text-sm text-muted-foreground">
                Add a UI kit, template, or 3D pack to get started.
              </p>
            </div>
            <Button asChild onClick={close}>
              <Link href="/explore">Explore Products</Link>
            </Button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-border/70 overflow-y-auto px-5 py-4 sm:px-6">
              {items.map((item) => {
                const max = getCartItemMaxQuantity(item);
                const atMax = item.quantity >= max;
                const atMin = item.quantity <= 1;
                const lineTotal = item.price * item.quantity;

                return (
                  <li key={item.slug} className="flex gap-3 py-4 first:pt-0 last:pb-0">
                    <ProductThumb category={item.category} imageUrl={item.thumbnailUrl} alt={item.title} className="h-16 w-16 shrink-0" />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{item.title}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {formatPrice(item.price)} each
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.slug)}
                          aria-label={`Remove ${item.title} from cart`}
                          className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-full border border-border bg-background">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.slug, item.quantity - 1)}
                            disabled={atMin}
                            aria-label={`Decrease quantity of ${item.title}`}
                            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span
                            aria-live="polite"
                            className="w-7 text-center text-xs font-semibold tabular-nums"
                          >
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.slug, item.quantity + 1)}
                            disabled={atMax}
                            aria-label={`Increase quantity of ${item.title}`}
                            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <span className="text-right">
                          {item.originalPrice !== undefined && item.originalPrice > item.price && (
                            <span className="mr-1.5 text-xs text-muted-foreground line-through">
                              {formatPrice(item.originalPrice * item.quantity)}
                            </span>
                          )}
                          <span className="text-sm font-semibold">{formatPrice(lineTotal)}</span>
                        </span>
                      </div>

                      {atMax && item.stock !== undefined && (
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {item.stock <= 0
                            ? "Out of stock — remove to continue"
                            : "Maximum available quantity reached"}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-border bg-card px-5 py-4 sm:px-6">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Subtotal</span>
                <span className="font-display text-xl font-bold">{formatPrice(total)}</span>
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Final amount and taxes are confirmed at checkout.
              </p>

              {hasStockIssue || !canPurchase ? (
                <>
                  <Button type="button" size="lg" className="mt-4 w-full" disabled>
                    Checkout
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <p role="alert" className="mt-2 text-xs text-destructive">
                    {canPurchase
                      ? "Some items are out of stock. Remove them to continue."
                      : BUYER_ONLY_MESSAGE}
                  </p>
                </>
              ) : (
                <Button asChild size="lg" className="mt-4 w-full" onClick={close}>
                  <Link href="/checkout">
                    Checkout
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mt-2 w-full text-muted-foreground"
                onClick={close}
              >
                Continue shopping
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
