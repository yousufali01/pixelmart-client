"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Loader2,
  RefreshCw,
  RotateCcw,
  XCircle,
} from "lucide-react";

import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { removePurchasedFromCart } from "@/lib/cart";
import {
  CheckoutVerificationError,
  findPendingCheckout,
  markCartCleared,
  startStripeCheckout,
  verifyCheckoutSession,
  type CheckoutVerification,
} from "@/lib/checkout";
import { ApiError, formatDate, formatMoney } from "@/lib/dashboard-api";
import { useToast } from "@/providers/ToastProvider";

const POLL_INTERVAL_MS = 3000;
const POLL_LIMIT_MS = 90_000;

type ViewState =
  | { kind: "verifying" }
  | { kind: "result"; result: CheckoutVerification }
  | { kind: "error"; message: string; signIn?: boolean };

export function CheckoutSuccessClient({ sessionId }: { sessionId?: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [view, setView] = React.useState<ViewState>(
    sessionId ? { kind: "verifying" } : { kind: "error", message: "No checkout session was provided." }
  );
  const [pollingStopped, setPollingStopped] = React.useState(false);
  const [retrying, setRetrying] = React.useState(false);
  const [retryError, setRetryError] = React.useState<string | null>(null);
  const startedAt = React.useRef(Date.now());
  const retryingRef = React.useRef(false);
  const notifiedRef = React.useRef<string | null>(null);
  const finalizedRef = React.useRef<string | null>(null);

  const verify = React.useCallback(async () => {
    if (!sessionId) return null;
    try {
      const result = await verifyCheckoutSession(sessionId);
      setView({ kind: "result", result });
      if (result.state === "paid" || result.state === "already_paid") {
        if (finalizedRef.current !== sessionId) {
          finalizedRef.current = sessionId;
          // Only a backend-confirmed payment clears the purchased items (once).
          const record = findPendingCheckout(sessionId);
          if (record && !record.cartCleared) {
            if (record.fromCart) removePurchasedFromCart(record.productIds);
            markCartCleared(sessionId);
          }
          // Refresh order history / server-rendered dashboard data.
          window.dispatchEvent(new Event("pixelmart-orders-updated"));
          router.refresh();
        }
        if (result.state === "paid" && notifiedRef.current !== sessionId) {
          notifiedRef.current = sessionId;
          toast.success("Payment successful! Your order has been placed.");
        }
      } else if (
        (result.state === "failed" || result.state === "expired") &&
        notifiedRef.current !== `${sessionId}:${result.state}`
      ) {
        notifiedRef.current = `${sessionId}:${result.state}`;
        if (result.state === "failed" && result.orderId) {
          // Verified failure from the backend: show the dedicated Payment Failed page.
          router.replace(`/checkout/failed?order_id=${encodeURIComponent(result.orderId)}`);
        }
        toast.error(
          result.state === "failed" ? "Payment failed" : "Checkout session expired",
          result.state === "failed"
            ? result.failureMessage || "Your payment didn't go through and you were not charged."
            : "The checkout session expired before payment was completed. You were not charged."
        );
      }
      return result;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setView({ kind: "error", message: "Please sign in to see this payment.", signIn: true });
      } else {
        setView({
          kind: "error",
          message:
            err instanceof CheckoutVerificationError || err instanceof Error
              ? err.message
              : "We couldn't verify this payment.",
        });
      }
      return null;
    }
  }, [sessionId, router, toast]);

  // Verify on load (and on refresh); keep checking while Stripe/webhook is still processing.
  React.useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    startedAt.current = Date.now();
    setPollingStopped(false);
    const tick = async () => {
      const result = await verify();
      if (cancelled) return;
      if (result?.state === "pending") {
        if (Date.now() - startedAt.current < POLL_LIMIT_MS) {
          timer = window.setTimeout(tick, POLL_INTERVAL_MS);
        } else {
          setPollingStopped(true);
        }
      }
    };
    void tick();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [verify]);

  const checkAgain = async () => {
    setView({ kind: "verifying" });
    startedAt.current = Date.now();
    setPollingStopped(false);
    const result = await verify();
    if (result?.state === "pending") setPollingStopped(true);
  };

  const retryPayment = async (result: CheckoutVerification) => {
    if (!result.orderId || retryingRef.current) return;
    retryingRef.current = true;
    setRetrying(true);
    setRetryError(null);
    try {
      const record = sessionId ? findPendingCheckout(sessionId) : null;
      const url = await startStripeCheckout({
        orderId: result.orderId,
        productIds: record?.productIds ?? [],
        fromCart: record?.fromCart ?? false,
      });
      window.location.assign(url);
    } catch (err) {
      retryingRef.current = false;
      setRetrying(false);
      setRetryError(err instanceof Error ? err.message : "Unable to restart checkout.");
    }
  };

  if (view.kind === "verifying") {
    return (
      <StatusCard
        icon={<Loader2 className="mx-auto h-14 w-14 animate-spin text-primary" />}
        title="Verifying your payment…"
        description="We're confirming the payment with PixelMart. This usually takes a few seconds."
      />
    );
  }

  if (view.kind === "error") {
    return (
      <StatusCard
        icon={<AlertCircle className="mx-auto h-14 w-14 text-muted-foreground" />}
        title="We couldn't verify this payment"
        description={view.message}
      >
        <div className="flex flex-col justify-center gap-2.5 sm:flex-row">
          {view.signIn ? (
            <Button asChild>
              <Link href={`/login?redirect=${encodeURIComponent(`/checkout/success?session_id=${sessionId ?? ""}`)}`}>
                Sign in
              </Link>
            </Button>
          ) : (
            sessionId && (
              <Button onClick={() => void checkAgain()}>
                <RefreshCw className="h-4 w-4" />
                Try again
              </Button>
            )
          )}
          <Button asChild variant="outline">
            <Link href="/dashboard/buyer">View my orders</Link>
          </Button>
        </div>
      </StatusCard>
    );
  }

  const { result } = view;
  const summary = <OrderSummary result={result} />;

  switch (result.state) {
    case "paid":
      return (
        <StatusCard
          icon={<CheckCircle2 className="mx-auto h-14 w-14 text-mint" />}
          title="Payment Successful!"
          description="Thank you for your purchase on PixelMart. Your digital assets are ready in your Buyer Library."
        >
          {summary}
          <div className="flex flex-col justify-center gap-2.5 sm:flex-row">
            <Button asChild>
              <Link href="/dashboard/buyer">
                <Download className="h-4 w-4" />
                Go to Downloads
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/explore">Continue Exploring</Link>
            </Button>
          </div>
        </StatusCard>
      );

    case "pending":
      return (
        <StatusCard
          icon={
            pollingStopped ? (
              <Clock className="mx-auto h-14 w-14 text-primary" />
            ) : (
              <Loader2 className="mx-auto h-14 w-14 animate-spin text-primary" />
            )
          }
          title={pollingStopped ? "Payment still processing" : "Confirming your payment…"}
          description={
            pollingStopped
              ? "Stripe hasn't confirmed this payment yet. Some payment methods take longer; we'll update your order as soon as it's confirmed."
              : "Waiting for Stripe to confirm your payment. Don't close this page."
          }
        >
          {summary}
          <div className="flex flex-col justify-center gap-2.5 sm:flex-row">
            {pollingStopped && (
              <Button onClick={() => void checkAgain()}>
                <RefreshCw className="h-4 w-4" />
                Check again
              </Button>
            )}
            {result.checkoutUrl && (
              <Button asChild variant="outline">
                <a href={result.checkoutUrl}>
                  <CreditCard className="h-4 w-4" />
                  Resume payment
                </a>
              </Button>
            )}
            <Button asChild variant="outline">
              <Link href="/dashboard/buyer">View my orders</Link>
            </Button>
          </div>
        </StatusCard>
      );

    case "failed":
    case "expired":
      return (
        <StatusCard
          icon={<XCircle className="mx-auto h-14 w-14 text-destructive" />}
          title={result.state === "failed" ? "Payment failed" : "Checkout session expired"}
          description={
            result.state === "failed"
              ? result.failureMessage || "Your payment didn't go through and you were not charged."
              : "This checkout link expired before payment was completed. You were not charged."
          }
        >
          {summary}
          {retryError && (
            <p role="alert" className="text-sm text-destructive">
              {retryError}
            </p>
          )}
          <div className="flex flex-col justify-center gap-2.5 sm:flex-row">
            <Button onClick={() => void retryPayment(result)} disabled={retrying || !result.orderId}>
              {retrying ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
              Try payment again
            </Button>
            <Button asChild variant="outline">
              <Link href="/checkout">Back to cart</Link>
            </Button>
          </div>
        </StatusCard>
      );

    case "cancelled":
      return (
        <StatusCard
          icon={<XCircle className="mx-auto h-14 w-14 text-muted-foreground" />}
          title="Order cancelled"
          description="This order was cancelled and you were not charged. Your cart items are still saved."
        >
          {summary}
          <div className="flex flex-col justify-center gap-2.5 sm:flex-row">
            <Button asChild>
              <Link href="/checkout">Return to Checkout</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/explore">Explore Products</Link>
            </Button>
          </div>
        </StatusCard>
      );

    case "already_paid":
      return (
        <StatusCard
          icon={<CheckCircle2 className="mx-auto h-14 w-14 text-mint" />}
          title="This order was already paid"
          description={
            result.paymentStatus.toLowerCase() === "refunded"
              ? "An earlier payment already completed this order, so this extra payment was refunded automatically. Your files are in your Buyer Library."
              : "An earlier payment already completed this order. Your files are in your Buyer Library."
          }
        >
          {summary}
          <div className="flex justify-center">
            <Button asChild>
              <Link href="/dashboard/buyer">Go to Downloads</Link>
            </Button>
          </div>
        </StatusCard>
      );

    case "refunded":
      return (
        <StatusCard
          icon={<RotateCcw className="mx-auto h-14 w-14 text-muted-foreground" />}
          title="Payment refunded"
          description="This payment was refunded, so its downloads are no longer available."
        >
          {summary}
          <div className="flex justify-center">
            <Button asChild variant="outline">
              <Link href="/dashboard/buyer">View my orders</Link>
            </Button>
          </div>
        </StatusCard>
      );

    default:
      return (
        <StatusCard
          icon={<AlertCircle className="mx-auto h-14 w-14 text-muted-foreground" />}
          title="Payment status unavailable"
          description="We couldn't determine this payment's status yet. Check your order history."
        >
          {summary}
          <div className="flex flex-col justify-center gap-2.5 sm:flex-row">
            <Button onClick={() => void checkAgain()}>
              <RefreshCw className="h-4 w-4" />
              Check again
            </Button>
            <Button asChild variant="outline">
              <Link href="/dashboard/buyer">View my orders</Link>
            </Button>
          </div>
        </StatusCard>
      );
  }
}

function StatusCard({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <Card className="mx-auto max-w-lg text-center" role="status" aria-live="polite">
      <CardHeader>
        {icon}
        <CardTitle className="mt-3 text-2xl">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {children && <CardContent className="space-y-4">{children}</CardContent>}
    </Card>
  );
}

function OrderSummary({ result }: { result: CheckoutVerification }) {
  if (!result.orderNumber && result.total === null && result.items.length === 0) return null;
  const discount =
    result.subtotal !== null && result.total !== null ? Math.max(0, result.subtotal - result.total) : 0;
  const dateValue = result.paidAt || result.createdAt;
  return (
    <div className="rounded-xl bg-muted/50 px-4 py-3 text-left text-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 truncate font-medium text-foreground">
          {result.orderNumber ? `Order #${result.orderNumber}` : "Order"}
        </span>
        <StatusBadge status={result.orderStatus || result.paymentStatus || "PENDING"} />
      </div>
      {(result.paymentStatus || dateValue) && (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
          {result.paymentStatus && (
            <span>
              Payment: <span className="font-medium text-foreground">{result.paymentStatus}</span>
            </span>
          )}
          {dateValue && (
            <span>
              {result.paidAt ? "Paid" : "Created"} {formatDate(dateValue)}
            </span>
          )}
        </div>
      )}
      {result.items.length > 0 && (
        <ul className="mt-3 space-y-1.5 border-t border-border/70 pt-2">
          {result.items.map((item, idx) => (
            <li key={item.productId || idx} className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="block truncate">{item.title}</span>
                <span className="text-xs text-muted-foreground">
                  {item.quantity} × {formatMoney(item.unitPrice)}
                </span>
              </div>
              <span className="shrink-0 tabular-nums">{formatMoney(item.lineTotal)}</span>
            </li>
          ))}
        </ul>
      )}
      {result.subtotal !== null && (
        <div className="mt-2 flex items-center justify-between border-t border-border/70 pt-2 text-xs text-muted-foreground">
          <span>Subtotal</span>
          <span className="tabular-nums">{formatMoney(result.subtotal)}</span>
        </div>
      )}
      {discount > 0 && (
        <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
          <span>Discount</span>
          <span className="tabular-nums">−{formatMoney(discount)}</span>
        </div>
      )}
      {result.total !== null && (
        <div className="mt-2 flex items-center justify-between border-t border-border/70 pt-2 font-semibold">
          <span>Total</span>
          <span className="tabular-nums">{formatMoney(result.total)}</span>
        </div>
      )}
    </div>
  );
}
