"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, CreditCard, Loader2, ShieldCheck, ShoppingCart, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCart } from "@/lib/cart";
import { apiRequest, formatMoney } from "@/lib/dashboard-api";
import type { Product } from "@/lib/types";

interface CheckoutClientProps {
  directProduct: Product | null;
  user: {
    name: string;
    email: string;
  };
}

export function CheckoutClient({ directProduct, user }: CheckoutClientProps) {
  const { items: cartItems, removeItem } = useCart();

  const checkoutItems = React.useMemo(() => {
    if (directProduct) {
      return [
        {
          productId: directProduct.id || directProduct.slug,
          slug: directProduct.slug,
          title: directProduct.title,
          price: directProduct.price,
          category: directProduct.category,
          quantity: 1,
        },
      ];
    }
    return cartItems;
  }, [directProduct, cartItems]);

  const [billingName, setBillingName] = React.useState(user.name);
  const [billingEmail, setBillingEmail] = React.useState(user.email);
  const [country, setCountry] = React.useState("US");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const subtotal = checkoutItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handlePayWithStripe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checkoutItems.length === 0) return;
    setError(null);
    setSubmitting(true);

    try {
      // 1. Create server-authoritative order
      const orderRes = await apiRequest<{ _id?: string; id?: string; order?: { _id?: string; id?: string } }>(
        "/orders",
        {
          method: "POST",
          body: JSON.stringify({
            items: checkoutItems.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
            })),
            billingDetails: {
              name: billingName.trim(),
              email: billingEmail.trim(),
              country: country.trim(),
            },
          }),
        }
      );

      const orderId =
        orderRes.data?.id ??
        orderRes.data?._id ??
        orderRes.data?.order?.id ??
        orderRes.data?.order?._id;

      if (!orderId) {
        throw new Error("Order created but no order ID was returned.");
      }

      // 2. Create hosted Stripe Checkout Session
      const payRes = await apiRequest<{ url?: string; checkoutUrl?: string; sessionUrl?: string }>(
        "/payments/checkout",
        {
          method: "POST",
          body: JSON.stringify({ orderId }),
        }
      );

      const url = payRes.data?.url ?? payRes.data?.checkoutUrl ?? payRes.data?.sessionUrl;
      if (!url) {
        throw new Error("Stripe Checkout URL was not returned by the server.");
      }

      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to start Stripe checkout.");
      setSubmitting(false);
    }
  };

  if (checkoutItems.length === 0) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <CardHeader>
          <ShoppingCart className="mx-auto h-10 w-10 text-muted-foreground" />
          <CardTitle className="mt-2">Your checkout is empty</CardTitle>
          <CardDescription>
            Add a UI kit, template, or 3D pack to your cart before checking out.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/explore">Explore Marketplace</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
      {/* Billing form */}
      <Card className="lg:col-span-3">
        <CardHeader>
          <CardTitle>Billing Details</CardTitle>
          <CardDescription>
            Orders and pricing are verified server-side before redirecting to Stripe.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePayWithStripe} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="bill-name">Full Name</Label>
              <Input
                id="bill-name"
                value={billingName}
                onChange={(e) => setBillingName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bill-email">Receipt Email</Label>
              <Input
                id="bill-email"
                type="email"
                value={billingEmail}
                onChange={(e) => setBillingEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bill-country">Country</Label>
              <Input
                id="bill-country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="US"
              />
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Redirecting to Stripe...
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4" />
                  Pay {formatMoney(subtotal)} with Stripe
                </>
              )}
            </Button>

            <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-mint" />
              PCI-compliant hosted Stripe Checkout · instant signed downloads after payment
            </p>
          </form>
        </CardContent>
      </Card>

      {/* Order summary */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Order Summary</CardTitle>
          <CardDescription>{checkoutItems.length} item(s)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul className="divide-y divide-border/70">
            {checkoutItems.map((item) => (
              <li key={item.slug} className="flex items-center justify-between gap-3 py-3 first:pt-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{item.title}</p>
                  <p className="text-xs text-muted-foreground">Qty {item.quantity}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">
                    {formatMoney(item.price * item.quantity)}
                  </span>
                  {!directProduct && (
                    <button
                      type="button"
                      onClick={() => removeItem(item.slug)}
                      aria-label={`Remove ${item.title}`}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between border-t border-border pt-4">
            <span className="text-sm font-medium text-muted-foreground">Total</span>
            <span className="font-display text-2xl font-bold">{formatMoney(subtotal)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
