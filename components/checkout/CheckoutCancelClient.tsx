"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, CreditCard, Loader2, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  latestPendingCheckout,
  startStripeCheckout,
  verifyOrder,
  type CheckoutState,
  type PendingCheckout,
} from "@/lib/checkout";
import { useToast } from "@/providers/ToastProvider";

/**
 * Stripe sends the buyer here when they leave Checkout. The page re-reads the
 * order from the backend (the payment may still have gone through) and lets the
 * buyer resume payment for the same order. The cart is never touched here.
 */
export function CheckoutCancelClient({
  orderId,
  variant = "cancel",
}: {
  orderId?: string;
  /** Which route rendered it; the heading still follows the order's verified state. */
  variant?: "cancel" | "failed";
}) {
  const { toast } = useToast();
  const [record, setRecord] = React.useState<PendingCheckout | null>(null);
  const [state, setState] = React.useState<CheckoutState | "checking" | "none">("checking");
  const [failureMessage, setFailureMessage] = React.useState("");
  const [resuming, setResuming] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const resumingRef = React.useRef(false);
  const notifiedRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    // The backend adds ?order_id= to the cancel URL; it is only a lookup key
    // (GET /orders/:id enforces ownership). Older links fall back to this
    // browser's most recent checkout.
    let cancelled = false;
    const latest = latestPendingCheckout();
    const target: PendingCheckout | null = orderId
      ? latest?.orderId === orderId
        ? latest
        : { orderId, paymentId: "", sessionId: "", productIds: [], fromCart: false, createdAt: Date.now() }
      : latest && !latest.cartCleared
        ? latest
        : null;
    setRecord(target);
    if (!target) {
      setState("none");
      return;
    }
    verifyOrder(target.orderId, target.paymentId || undefined)
      .then((result) => {
        if (cancelled) return;
        setState(result.state);
        setFailureMessage(result.failureMessage);
        if (notifiedRef.current === target.orderId) return;
        notifiedRef.current = target.orderId;
        if (result.state === "failed") {
          toast.error(
            "Payment failed",
            result.failureMessage || "Your payment was not completed and you were not charged."
          );
        } else if (result.state === "expired") {
          toast.error("Checkout session expired", "You were not charged. You can start payment again.");
        } else if (result.state === "pending" || result.state === "cancelled") {
          toast.info("Checkout cancelled", "Your cart items are still saved.");
        } else if (result.state === "paid") {
          toast.success("Payment already completed", "This order has already been paid.");
        }
      })
      .catch(() => {
        if (!cancelled) setState("none");
      });
    return () => {
      cancelled = true;
    };
  }, [orderId, toast]);

  const resume = async () => {
    if (!record || resumingRef.current) return;
    resumingRef.current = true;
    setResuming(true);
    setError(null);
    try {
      const url = await startStripeCheckout({
        orderId: record.orderId,
        productIds: record.productIds,
        fromCart: record.fromCart,
      });
      window.location.assign(url);
    } catch (err) {
      resumingRef.current = false;
      setResuming(false);
      setError(err instanceof Error ? err.message : "Unable to resume checkout.");
    }
  };

  if (state === "paid" && record) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <CardHeader>
          <CheckCircle2 className="mx-auto h-14 w-14 text-mint" />
          <CardTitle className="mt-3 text-2xl">This order is already paid</CardTitle>
          <CardDescription>
            Your last payment went through, so there is nothing to cancel. Your files are in your Buyer Library.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col justify-center gap-2.5 sm:flex-row">
          {record.sessionId && (
            <Button asChild>
              <Link href={`/checkout/success?session_id=${encodeURIComponent(record.sessionId)}`}>View payment</Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link href="/dashboard/buyer">Go to Downloads</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const canResume = record && (state === "pending" || state === "expired" || state === "failed");
  const heading =
    state === "failed"
      ? "Payment Failed"
      : state === "expired"
        ? "Checkout Expired"
        : state === "none" && variant === "failed"
          ? "Payment Failed"
          : "Checkout Cancelled";
  const description =
    state === "failed"
      ? failureMessage || "Your payment was not completed and you were not charged. Your cart items are still saved."
      : state === "expired"
        ? "This checkout session expired before payment was completed. You were not charged. Your cart items are still saved."
        : "Your payment was not completed and no charges were made. Your cart items are still saved.";

  return (
    <Card className="mx-auto max-w-lg text-center">
      <CardHeader>
        <XCircle className="mx-auto h-14 w-14 text-muted-foreground" />
        <CardTitle className="mt-3 text-2xl">{heading}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex flex-col justify-center gap-2.5 sm:flex-row">
          {state === "checking" ? (
            <Button disabled>
              <Loader2 className="h-4 w-4 animate-spin" />
              Checking order…
            </Button>
          ) : canResume ? (
            <Button onClick={() => void resume()} disabled={resuming}>
              {resuming ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
              Resume payment
            </Button>
          ) : (
            <Button asChild>
              <Link href="/checkout">Return to Checkout</Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link href={canResume ? "/checkout" : "/explore"}>{canResume ? "Back to cart" : "Explore Products"}</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
