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

  const handleAdd = () => {
    addItem({
      productId: product.id || product.slug,
      slug: product.slug,
      title: product.title,
      price: product.price,
      originalPrice: product.originalPrice,
      category: product.category,
      stock: product.stock,
    });
    toast.success("Added to cart", `${product.title} is now in your cart.`);
    openCart();
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  };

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
