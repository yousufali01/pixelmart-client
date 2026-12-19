"use client";

import * as React from "react";
import { Check, ShoppingCart } from "lucide-react";

import { useCartDrawer } from "@/components/cart/CartProvider";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { useToast } from "@/providers/ToastProvider";
import type { Product } from "@/lib/types";

export function AddToCartButton({ product }: { product: Product }) {
  const { addItem } = useCart();
  const { openCart } = useCartDrawer();
  const { toast } = useToast();
  const [added, setAdded] = React.useState(false);
  const outOfStock = product.stock !== undefined && product.stock !== null && product.stock <= 0;

  const handleAdd = () => {
    const result = addItem({
      productId: product.id || product.slug,
      slug: product.slug,
      title: product.title,
      price: product.price,
      originalPrice: product.originalPrice,
      category: product.category,
      thumbnailUrl: product.thumbnailUrl,
      stock: product.stock,
    });
    if (result.added) {
      toast.success("Added to cart", `${product.title} is now in your cart.`);
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1600);
    } else if (result.reason === "max-quantity") {
      toast.info(
        "Maximum quantity reached",
        `${product.title} is already at the maximum available quantity (${result.max}).`
      );
    } else {
      toast.error("Out of stock", `${product.title} is currently unavailable.`);
    }
    openCart();
  };

  if (outOfStock) {
    return (
      <Button type="button" variant="outline" size="lg" className="w-full" disabled>
        <ShoppingCart className="h-4 w-4" />
        Out of Stock
      </Button>
    );
  }

  return (
    <Button type="button" variant="outline" size="lg" className="w-full" onClick={handleAdd}>
      {added ? (
        <>
          <Check className="h-4 w-4 text-mint" />
          Added to Cart
        </>
      ) : (
        <>
          <ShoppingCart className="h-4 w-4" />
          Add to Cart
        </>
      )}
    </Button>
  );
}
