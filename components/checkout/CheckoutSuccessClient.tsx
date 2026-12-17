"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Download, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { clearCart } from "@/lib/cart";
import { apiRequest } from "@/lib/dashboard-api";

export function CheckoutSuccessClient({ orderId }: { orderId?: string }) {
  const [status, setStatus] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(Boolean(orderId));

  React.useEffect(() => {
    clearCart();
    if (!orderId) return;
    apiRequest<{ status?: string }>(`/orders/${orderId}`)
      .then((res) => setStatus(String(res.data?.status ?? "paid")))
      .catch(() => setStatus(null))
      .finally(() => setLoading(false));
  }, [orderId]);

  return (
    <Card className="mx-auto max-w-lg text-center">
      <CardHeader>
        <CheckCircle2 className="mx-auto h-14 w-14 text-mint" />
        <CardTitle className="mt-3 text-2xl">Payment Successful!</CardTitle>
        <CardDescription>
          Thank you for your purchase on PixelMart. Your digital assets are ready in your Buyer
          Library.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading && (
          <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Verifying order status...
          </p>
        )}
        {status && (
          <p className="text-xs font-medium uppercase tracking-wider text-mint">
            Order Status: {status}
          </p>
        )}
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
      </CardContent>
    </Card>
  );
}
