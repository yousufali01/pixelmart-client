import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";

import { CheckoutClient } from "@/components/checkout/CheckoutClient";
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
  const session = await requireAuth(
    slug ? `/checkout?product=${encodeURIComponent(slug)}` : "/checkout"
  );
  const product = slug ? await getProduct(slug) : null;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex items-center justify-center gap-2 text-sm font-medium text-mint">
        <ShieldCheck className="h-4 w-4" />
        Secure Stripe checkout — PCI-compliant, signed downloads
      </div>

      <CheckoutClient
        directProduct={product}
        user={{
          name: session.user.name || "",
          email: session.user.email,
        }}
      />
    </div>
  );
}
