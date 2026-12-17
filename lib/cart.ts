"use client";

import * as React from "react";

export interface CartItem {
  productId: string;
  slug: string;
  title: string;
  price: number;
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
