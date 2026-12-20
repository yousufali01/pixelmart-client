"use client";

import { useSession } from "@/lib/auth-client";

/**
 * Who may buy: only buyer accounts. Guests may start a purchase and are sent to
 * login by the checkout route. This only shapes the UI — the Express API
 * re-checks the role from the Better Auth session on every purchase request.
 */
export interface PurchaseAccess {
  /** False only for a signed-in seller or admin. */
  canPurchase: boolean;
  /** Lower-case role label of a blocked account, for the notice text. */
  blockedRole: "seller" | "admin" | null;
}

export function usePurchaseAccess(): PurchaseAccess {
  const { data } = useSession();
  const role = String((data?.user as { role?: string } | undefined)?.role ?? "").toLowerCase();
  const blockedRole = role === "seller" || role === "admin" ? role : null;
  return { canPurchase: blockedRole === null, blockedRole };
}

export const BUYER_ONLY_MESSAGE = "Purchasing is available to buyer accounts only.";
