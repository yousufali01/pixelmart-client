import type { Metadata } from "next";
import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";

import { CheckoutClient } from "@/components/checkout/CheckoutClient";
import { getProduct } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { getDashboardPath, normalizeRole, requireAuth } from "@/lib/auth-server";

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

  // Only buyer accounts may purchase; the API enforces the same rule (403).
  const role = normalizeRole(session.user.role);
  if (role !== "BUYER") {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col items-center px-4 py-20 text-center sm:px-6">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Lock className="h-6 w-6" />
        </span>
        <h1 className="mt-5 font-display text-2xl font-bold tracking-tight">Checkout is for buyer accounts</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You&apos;re signed in as {role === "ADMIN" ? "an admin" : "a seller"}. Seller and admin accounts can&apos;t
          purchase products on PixelMart.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href={getDashboardPath(role)}>Go to dashboard</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/explore">Browse products</Link>
          </Button>
        </div>
      </div>
    );
  }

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
