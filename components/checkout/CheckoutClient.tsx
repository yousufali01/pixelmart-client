"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, CreditCard, Loader2, ShieldCheck, ShoppingCart, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getCartItems, updateCartPrices, useCart, type CartItem } from "@/lib/cart";
import { startStripeCheckout } from "@/lib/checkout";
import { ApiError, apiRequest, formatMoney } from "@/lib/dashboard-api";
import type { Product } from "@/lib/types";

type RecordItem = Record<string, unknown>;

interface ServerOrder {
  id: string;
  orderNumber: string;
  subtotal: number;
  total: number;
  items: { productId: string; title: string; unitPrice: number; quantity: number; lineTotal: number }[];
}

function parseServerOrder(data: RecordItem | null | undefined): ServerOrder | null {
  if (!data) return null;
  const id = String(data.id ?? data._id ?? "");
  const subtotal = Number(data.subtotal);
  const total = Number(data.total);
  if (!id || !Number.isFinite(subtotal) || !Number.isFinite(total)) return null;
  const rawItems = Array.isArray(data.items) ? (data.items as RecordItem[]) : [];
  return {
    id,
    orderNumber: String(data.orderNumber ?? ""),
    subtotal,
    total,
    items: rawItems.map((item) => {
      const unitPrice = Number(item.unitPrice ?? 0) || 0;
      const quantity = Math.max(1, Math.floor(Number(item.quantity ?? 1) || 1));
      const lineTotalRaw = Number(item.lineTotal);
      return {
        productId: String(item.productId ?? ""),
        title: String(item.title ?? "Digital product"),
        unitPrice,
        quantity,
        lineTotal: Number.isFinite(lineTotalRaw) ? lineTotalRaw : unitPrice * quantity,
      };
    }),
  };
}

/** Live catalog price for a product (sale price wins when lower). */
function livePrice(product: RecordItem): {
  price: number;
  originalPrice?: number;
  title?: string;
  stock?: number | null;
  thumbnailUrl?: string;
} | null {
  const base = Number(product.price);
  if (!Number.isFinite(base)) return null;
  const sale = product.salePrice === null || product.salePrice === undefined ? NaN : Number(product.salePrice);
  const onSale = Number.isFinite(sale) && sale < base;
  let stock: number | null | undefined;
  if (product.stock === null) stock = null;
  else if (product.stock !== undefined) {
    const parsedStock = Number(product.stock);
    if (Number.isFinite(parsedStock) && parsedStock >= 0) stock = Math.floor(parsedStock);
  }
  return {
    price: onSale ? sale : base,
    originalPrice: onSale ? base : undefined,
    title: String(product.title ?? "") || undefined,
    stock,
    thumbnailUrl: String(product.thumbnailUrl ?? "") || undefined,
  };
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
          thumbnailUrl: directProduct.thumbnailUrl,
          quantity: 1,
          stock: directProduct.stock,
        },
      ];
    }
    return cartItems;
  }, [directProduct, cartItems]);

  // Cart prices were saved when items were added: refresh them from the live
  // catalog so the summary matches what the server will charge.
  const [unavailable, setUnavailable] = React.useState<string[]>([]);
  const [pricesChecked, setPricesChecked] = React.useState(Boolean(directProduct));
  const [serverOrder, setServerOrder] = React.useState<ServerOrder | null>(null);
  const cartSlugs = cartItems.map((i) => i.slug).join("|");
  const cartSignature = cartItems.map((i) => `${i.slug}:${i.quantity}`).join("|");
  React.useEffect(() => {
    // Any cart edit invalidates a previously created (unpaid) order summary.
    setServerOrder(null);
  }, [cartSignature]);
  React.useEffect(() => {
    if (directProduct || !cartSlugs) {
      setPricesChecked(true);
      return;
    }
    let cancelled = false;
    setPricesChecked(false);
    (async () => {
      const updates: Record<
        string,
        { price: number; originalPrice?: number; title?: string; stock?: number | null; thumbnailUrl?: string }
      > = {};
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
  const stockBlocked = checkoutItems.some(
    (item) =>
      item.stock !== undefined &&
      item.stock !== null &&
      (item.stock <= 0 || item.quantity > item.stock)
  );
  const blocked = unavailable.length > 0 || stockBlocked || !pricesChecked;

  // Derived summary: once the backend has priced the order, show its numbers.
  const summaryItems = serverOrder
    ? serverOrder.items.map((item) => ({
        key: item.productId || item.title,
        title: item.title,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        lineTotal: item.lineTotal,
      }))
    : checkoutItems.map((item) => ({
        key: item.slug,
        title: item.title,
        quantity: item.quantity,
        unitPrice: item.price,
        lineTotal: item.price * item.quantity,
      }));
  const displaySubtotal = serverOrder ? serverOrder.subtotal : subtotal;
  const displayTotal = serverOrder ? serverOrder.total : total;
  const displayDiscount = serverOrder
    ? Math.max(0, Math.round((serverOrder.subtotal - serverOrder.total) * 100) / 100)
    : discount;

  const submittingRef = React.useRef(false);

  const handlePayWithStripe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || submitting) return;
    const latestCart = directProduct ? checkoutItems : getCartItems();
    const payItems = latestCart.filter(
      (item) => item.productId && Number.isFinite(item.quantity) && item.quantity >= 1
    );
    if (payItems.length === 0) {
      setError("Your cart is empty. Add a product before checking out.");
      return;
    }
    if (
      payItems.some(
        (item) =>
          item.stock !== undefined &&
          item.stock !== null &&
          (item.stock <= 0 || item.quantity > item.stock)
      )
    ) {
      setError("Some items exceed available stock. Update your cart and try again.");
      return;
    }
    if (unavailable.length > 0 || !pricesChecked) return;

    submittingRef.current = true;
    setError(null);
    setSubmitting(true);

    const orderItems = payItems.map((item) => ({
      productId: item.productId,
      quantity: Math.floor(item.quantity),
    }));
    const productIds = orderItems.map((i) => i.productId);
    const billing = {
      name: billingName.trim(),
      email: billingEmail.trim(),
      country: country.trim(),
    };
    const signature = `${orderItems
      .map((i) => `${i.productId}x${i.quantity}`)
      .sort()
      .join(",")}|${billing.name}|${billing.email}|${billing.country}`;

    try {
      let orderId = createdOrder.current?.signature === signature ? createdOrder.current.orderId : "";
      if (!orderId) {
        // 1. Server-authoritative order: prices and totals are computed by the backend.
        const orderRes = await apiRequest<RecordItem>("/orders", {
          method: "POST",
          body: JSON.stringify({
            items: orderItems,
            billingDetails: billing,
          }),
        });
        orderId = String(orderRes.data?.id ?? orderRes.data?._id ?? "");
        if (!orderId) throw new Error("Order created but no order ID was returned.");
        createdOrder.current = { signature, orderId };
        const priced = parseServerOrder(orderRes.data);
        if (priced) setServerOrder(priced);
      }

      // 2. Hosted Stripe Checkout (the backend reuses an open session for this order).
      const url = await startStripeCheckout({ orderId, productIds, fromCart: !directProduct });
      window.location.assign(url);
    } catch (err) {
      submittingRef.current = false;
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

            {stockBlocked && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Some quantities exceed available stock. Update your cart to continue.</span>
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
                  {pricesChecked ? `Pay ${formatMoney(displayTotal)} with Stripe` : "Checking prices…"}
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
          <CardDescription>{summaryItems.length} item(s)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul className="divide-y divide-border/70">
            {summaryItems.map((item) => (
              <li key={item.key} className="flex items-center justify-between gap-3 py-3 first:pt-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{item.title}</p>
                  <p className="text-xs text-muted-foreground">
                    Qty {item.quantity}
                    {unavailable.includes(item.key) && (
                      <span className="ml-1 font-medium text-destructive">· No longer available</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-right">
                    <span className="text-sm font-semibold">{formatMoney(item.lineTotal)}</span>
                  </span>
                  {!directProduct && !serverOrder && (
                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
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
              <dd className="font-medium">{formatMoney(displaySubtotal)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Discount</dt>
              <dd className={displayDiscount > 0 ? "font-medium text-[hsl(var(--mint-strong))] dark:text-mint" : "font-medium"}>
                {displayDiscount > 0 ? `−${formatMoney(displayDiscount)}` : formatMoney(0)}
              </dd>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3">
              <dt className="font-medium text-muted-foreground">Total</dt>
              <dd className="font-display text-2xl font-bold">{formatMoney(displayTotal)}</dd>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {serverOrder
                ? "Totals shown are calculated by the server."
                : "Final amount is confirmed by the server before payment."}
            </p>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
