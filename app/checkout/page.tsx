import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";

import { ComingSoon } from "@/components/marketing/ComingSoon";
import { getProduct } from "@/lib/api";
import { requireAuth } from "@/lib/auth-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string }>;
}) {
  const { product: slug } = await searchParams;
  await requireAuth(slug ? `/checkout?product=${encodeURIComponent(slug)}` : "/checkout");
  const product = slug ? await getProduct(slug) : null;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex items-center justify-center gap-2 text-sm font-medium text-mint">
        <ShieldCheck className="h-4 w-4" />
        Secure Stripe checkout — PCI-compliant, signed downloads
      </div>

      {product && (
        <div className="mx-auto mb-4 flex max-w-md items-center gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-card">
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-sm font-semibold">{product.title}</p>
            <p className="text-xs text-muted-foreground">One-time purchase · instant download</p>
          </div>
          <p className="font-display text-lg font-bold">${product.price}</p>
        </div>
      )}

      <ComingSoon
        title="Checkout"
        phase="Phase 5 (Stripe)"
        description={
          product
            ? `Order creation, hosted Stripe Checkout, webhook confirmation, and signed download links for “${product.title}” arrive with the commerce milestone.`
            : "Order creation, hosted Stripe Checkout, webhook confirmation, and signed download links arrive with the commerce milestone."
        }
      />
    </div>
  );
}
