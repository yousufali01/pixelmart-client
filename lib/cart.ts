"use client";

import * as React from "react";

export interface CartItem {
  productId: string;
  slug: string;
  title: string;
  /** Price charged (the sale price when a sale is on). */
  price: number;
  /** Regular price when the item was on sale; used to show the discount. */
  originalPrice?: number;
  category: string;
  quantity: number;
}

const STORAGE_KEY = "pixelmart_cart_v1";
const CART_EVENT = "pixelmart-cart-updated";

function readStorage(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStorage(items: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function addToCart(item: Omit<CartItem, "quantity">) {
  const items = readStorage();
  const existing = items.find((i) => i.slug === item.slug);
  if (existing) {
    existing.quantity = Math.min(10, existing.quantity + 1);
    writeStorage([...items]);
  } else {
    writeStorage([...items, { ...item, quantity: 1 }]);
  }
}

export function removeFromCart(slug: string) {
  writeStorage(readStorage().filter((i) => i.slug !== slug));
}

/** Removes purchased products (by product id) and keeps everything else in the cart. */
export function removePurchasedFromCart(productIds: string[]) {
  const bought = new Set(productIds);
  const items = readStorage();
  const remaining = items.filter((i) => !bought.has(i.productId));
  if (remaining.length !== items.length) writeStorage(remaining);
}

/** Replaces stored prices with current catalog prices (by slug). */
export function updateCartPrices(updates: Record<string, { price: number; originalPrice?: number; title?: string }>) {
  const items = readStorage();
  let changed = false;
  const next = items.map((i) => {
    const u = updates[i.slug];
    if (!u) return i;
    if (u.price === i.price && u.originalPrice === i.originalPrice && (!u.title || u.title === i.title)) return i;
    changed = true;
    return { ...i, price: u.price, originalPrice: u.originalPrice, title: u.title || i.title };
  });
  if (changed) writeStorage(next);
}

export function clearCart() {
  writeStorage([]);
}

export function useCart() {
  const [items, setItems] = React.useState<CartItem[]>([]);

  React.useEffect(() => {
    setItems(readStorage());
    const sync = () => setItems(readStorage());
    window.addEventListener(CART_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CART_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  return {
    items,
    total,
    count,
    addItem: addToCart,
    removeItem: removeFromCart,
    clear: clearCart,
  };
}
