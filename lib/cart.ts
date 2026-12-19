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
  thumbnailUrl?: string;
  quantity: number;
  /** Units available. Falls back to the per-item cap when the API omits it. */
  stock?: number;
}

const STORAGE_KEY = "pixelmart_cart_v1";
const CART_EVENT = "pixelmart-cart-updated";

/** Cart quantities can never drop below one. */
export const MIN_CART_QUANTITY = 1;
/** Existing per-item cap used when the catalog does not report stock. */
export const DEFAULT_MAX_CART_QUANTITY = 10;

/**
 * Highest quantity allowed for an item. When the catalog reports finite stock
 * (including 0 for sold out) that wins; `undefined`/`null` means unlimited.
 */
export function getCartItemMaxQuantity(item: Pick<CartItem, "stock">): number {
  if (item.stock !== undefined && item.stock !== null) {
    const stock = Number(item.stock);
    if (Number.isFinite(stock)) return Math.max(0, Math.floor(stock));
  }
  return DEFAULT_MAX_CART_QUANTITY;
}

function clampQuantity(quantity: number, item: Pick<CartItem, "stock">): number {
  const max = getCartItemMaxQuantity(item);
  if (max < MIN_CART_QUANTITY) return max;
  if (!Number.isFinite(quantity)) return MIN_CART_QUANTITY;
  return Math.min(max, Math.max(MIN_CART_QUANTITY, Math.round(quantity)));
}

export interface AddToCartResult {
  added: boolean;
  reason?: "out-of-stock" | "max-quantity";
  quantity: number;
  max: number;
}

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

export function addToCart(item: Omit<CartItem, "quantity">): AddToCartResult {
  const items = readStorage();
  const existing = items.find((i) => i.slug === item.slug);
  const merged: CartItem = existing
    ? { ...existing, ...item, quantity: existing.quantity + 1 }
    : { ...item, quantity: MIN_CART_QUANTITY };
  const max = getCartItemMaxQuantity(merged);

  if (max < MIN_CART_QUANTITY) {
    return { added: false, reason: "out-of-stock", quantity: 0, max };
  }
  if (existing && existing.quantity >= max) {
    return { added: false, reason: "max-quantity", quantity: existing.quantity, max };
  }

  merged.quantity = clampQuantity(merged.quantity, merged);
  if (existing) {
    writeStorage(items.map((i) => (i.slug === item.slug ? merged : i)));
  } else {
    writeStorage([...items, merged]);
  }
  return { added: true, quantity: merged.quantity, max };
}

/** Latest persisted cart snapshot (safe to call from event handlers). */
export function getCartItems(): CartItem[] {
  return readStorage();
}

/** Sets an item's quantity, clamped between 1 and its available stock. */
export function updateCartQuantity(slug: string, quantity: number) {
  const items = readStorage();
  let changed = false;
  const next = items.map((item) => {
    if (item.slug !== slug) return item;
    const clamped = clampQuantity(quantity, item);
    if (clamped === item.quantity) return item;
    changed = true;
    return { ...item, quantity: clamped };
  });
  if (changed) writeStorage(next);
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

/** Replaces stored prices/stock with current catalog values (by slug). */
export function updateCartPrices(
  updates: Record<
    string,
    { price: number; originalPrice?: number; title?: string; stock?: number | null; thumbnailUrl?: string }
  >
) {
  const items = readStorage();
  let changed = false;
  const next = items.map((i) => {
    const u = updates[i.slug];
    if (!u) return i;
    const nextStock =
      u.stock === undefined
        ? i.stock
        : u.stock === null || !Number.isFinite(Number(u.stock))
          ? undefined
          : Math.max(0, Math.floor(Number(u.stock)));
    const nextTitle = u.title || i.title;
    const nextThumbnailUrl = u.thumbnailUrl || i.thumbnailUrl;
    const nextItem: CartItem = { ...i, price: u.price, originalPrice: u.originalPrice, title: nextTitle, stock: nextStock, thumbnailUrl: nextThumbnailUrl };
    if (getCartItemMaxQuantity(nextItem) >= MIN_CART_QUANTITY) {
      nextItem.quantity = clampQuantity(i.quantity, nextItem);
    }
    if (
      nextItem.price === i.price &&
      nextItem.originalPrice === i.originalPrice &&
      nextItem.title === i.title &&
      nextItem.stock === i.stock &&
      nextItem.thumbnailUrl === i.thumbnailUrl &&
      nextItem.quantity === i.quantity
    ) {
      return i;
    }
    changed = true;
    return nextItem;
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
    updateQuantity: updateCartQuantity,
    removeItem: removeFromCart,
    clear: clearCart,
  };
}
