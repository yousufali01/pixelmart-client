"use client";

import * as React from "react";

import { CartDrawer } from "@/components/cart/CartDrawer";

interface CartDrawerContextValue {
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  setOpen: (open: boolean) => void;
}

const CartDrawerContext = React.createContext<CartDrawerContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setOpen] = React.useState(false);
  const openCart = React.useCallback(() => setOpen(true), []);
  const closeCart = React.useCallback(() => setOpen(false), []);

  const value = React.useMemo<CartDrawerContextValue>(
    () => ({ isOpen, openCart, closeCart, setOpen }),
    [isOpen, openCart, closeCart]
  );

  return (
    <CartDrawerContext.Provider value={value}>
      {children}
      <CartDrawer open={isOpen} onOpenChange={setOpen} />
    </CartDrawerContext.Provider>
  );
}

export function useCartDrawer(): CartDrawerContextValue {
  const ctx = React.useContext(CartDrawerContext);
  if (!ctx) {
    return {
      isOpen: false,
      openCart: () => {},
      closeCart: () => {},
      setOpen: () => {},
    };
  }
  return ctx;
}
