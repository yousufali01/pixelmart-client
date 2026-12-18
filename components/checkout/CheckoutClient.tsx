"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, CreditCard, Loader2, ShieldCheck, ShoppingCart, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateCartPrices, useCart, type CartItem } from "@/lib/cart";
import { startStripeCheckout } from "@/lib/checkout";
import { ApiError, apiRequest, formatMoney } from "@/lib/dashboard-api";
import type { Product } from "@/lib/types";

type RecordItem = Record<string, unknown>;

/** Live catalog price for a product (sale price wins when lower). */
function livePrice(product: RecordItem): { price: number; originalPrice?: number; title?: string } | null {
  const base = Number(product.price);
  if (!Number.isFinite(base)) return null;
  const sale = product.salePrice === null || product.salePrice === undefined ? NaN : Number(product.salePrice);
  const onSale = Number.isFinite(sale) && sale < base;
  return { price: onSale ? sale : base, originalPrice: onSale ? base : undefined, title: String(product.title ?? "") || undefined };
}

interface CheckoutClientProps {
  directProduct: Product | null;
  user: {
    name: string;
    email: string;
  };
}

export function CheckoutClient({ directProduct, user }: CheckoutClientProps) {
  const { items: cartItems, removeItem } = useCart();

  const checkoutItems: CartItem[] = React.useMemo(() => {
    if (directProduct) {
      return [
        {
          productId: directProduct.id || directProduct.slug,
          slug: directProduct.slug,
          title: directProduct.title,
          price: directProduct.price,
          originalPrice: directProduct.originalPrice,
          category: directProduct.category,
          quantity: 1,
        },
      ];
    }
    return cartItems;
  }, [directProduct, cartItems]);

  // Cart prices were saved when items were added: refresh them from the live
  // catalog so the summary matches what the server will charge.
  const [unavailable, setUnavailable] = React.useState<string[]>([]);
  const [pricesChecked, setPricesChecked] = React.useState(Boolean(directProduct));
  const cartSlugs = cartItems.map((i) => i.slug).join("|");
  React.useEffect(() => {
    if (directProduct || !cartSlugs) {
      setPricesChecked(true);
      return;
    }
    let cancelled = false;
    setPricesChecked(false);
    (async () => {
      const updates: Record<string, { price: number; originalPrice?: number; title?: string }> = {};
      const missing: string[] = [];
      await Promise.all(
        cartSlugs.split("|").map(async (slug) => {
          try {
            const res = await apiRequest<RecordItem>(`/products/${encodeURIComponent(slug)}`);
            const live = res.data ? livePrice(res.data) : null;
            if (live) updates[slug] = live;
          } catch (err) {
            if (err instanceof ApiError && err.status === 404) missing.push(slug);
          }
        })
      );
      if (cancelled) return;
      updateCartPrices(updates);
      setUnavailable(missing);
      setPricesChecked(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [directProduct, cartSlugs]);

  const [billingName, setBillingName] = React.useState(user.name);
  const [billingEmail, setBillingEmail] = React.useState(user.email);
  const [country, setCountry] = React.useState("US");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  // The order created for this exact item list; reused if starting Stripe fails,
  // so a retry never creates a duplicate order.
  const createdOrder = React.useRef<{ signature: string; orderId: string } | null>(null);

  const subtotal = checkoutItems.reduce(
    (sum, item) => sum + (item.originalPrice ?? item.price) * item.quantity,
    0
  );
  const total = checkoutItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = Math.max(0, Math.round((subtotal - total) * 100) / 100);
  const blocked = unavailable.length > 0 || !pricesChecked;

  const handlePayWithStripe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checkoutItems.length === 0 || submitting || blocked) return;
    setError(null);
    setSubmitting(true);

    const productIds = checkoutItems.map((i) => i.productId);
    const signature = checkoutItems.map((i) => `${i.productId}x${i.quantity}`).sort().join(",");

    try {
      let orderId = createdOrder.current?.signature === signature ? createdOrder.current.orderId : "";
      if (!orderId) {
        // 1. Server-authoritative order: prices and totals are computed by the backend.
        const orderRes = await apiRequest<RecordItem>("/orders", {
          method: "POST",
          body: JSON.stringify({
            items: checkoutItems.map((i) => ({ productId: i.productId, quantity: i.quantity })),
            billingDetails: {
              name: billingName.trim(),
              email: billingEmail.trim(),
              country: country.trim(),
            },
          }),
        });
        orderId = String(orderRes.data?.id ?? orderRes.data?._id ?? "");
        if (!orderId) throw new Error("Order created but no order ID was returned.");
        createdOrder.current = { signature, orderId };
      }

      // 2. Hosted Stripe Checkout (the backend reuses an open session for this order).
      const url = await startStripeCheckout({ orderId, productIds, fromCart: !directProduct });
      window.location.assign(url);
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

            {unavailable.length > 0 && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Some items are no longer available. Remove them to continue.</span>
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={submitting || blocked}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Redirecting to Stripe...
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4" />
                  {pricesChecked ? `Pay ${formatMoney(total)} with Stripe` : "Checking prices…"}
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
                  <p className="text-xs text-muted-foreground">
                    Qty {item.quantity}
                    {unavailable.includes(item.slug) && (
                      <span className="ml-1 font-medium text-destructive">· No longer available</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-right">
                    {item.originalPrice !== undefined && item.originalPrice > item.price && (
                      <span className="mr-1.5 text-xs text-muted-foreground line-through">
                        {formatMoney(item.originalPrice * item.quantity)}
                      </span>
                    )}
                    <span className="text-sm font-semibold">{formatMoney(item.price * item.quantity)}</span>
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

          <dl className="space-y-2 border-t border-border pt-4 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="font-medium">{formatMoney(subtotal)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Discount</dt>
              <dd className={discount > 0 ? "font-medium text-[hsl(var(--mint-strong))] dark:text-mint" : "font-medium"}>
                {discount > 0 ? `−${formatMoney(discount)}` : formatMoney(0)}
              </dd>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3">
              <dt className="font-medium text-muted-foreground">Total</dt>
              <dd className="font-display text-2xl font-bold">{formatMoney(total)}</dd>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Final amount is confirmed by the server before payment.
            </p>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
