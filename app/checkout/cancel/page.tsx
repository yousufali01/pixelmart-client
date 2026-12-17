import type { Metadata } from "next";
import Link from "next/link";
import { XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Checkout Cancelled" };

export default function CheckoutCancelPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <Card className="mx-auto max-w-lg text-center">
        <CardHeader>
          <XCircle className="mx-auto h-14 w-14 text-muted-foreground" />
          <CardTitle className="mt-3 text-2xl">Checkout Cancelled</CardTitle>
          <CardDescription>
            Your payment was not completed and no charges were made. Your cart items are still saved.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col justify-center gap-2.5 sm:flex-row">
          <Button asChild>
            <Link href="/checkout">Return to Checkout</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/explore">Explore Products</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
