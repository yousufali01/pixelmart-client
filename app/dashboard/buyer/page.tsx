import type { Metadata } from "next";
import Link from "next/link";
import { Download, ShoppingBag, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Buyer Dashboard" };

export default async function BuyerDashboardPage() {
  const session = await requireRole(["BUYER", "SELLER", "ADMIN"], "/dashboard/buyer");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Buyer Dashboard
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Welcome back, {session.user.name || session.user.email}. Manage your orders and instant
          downloads.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShoppingBag className="h-4 w-4 text-primary" />
              Purchased Assets
            </CardTitle>
            <CardDescription>Your verified digital product orders</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link href="/explore">Browse Marketplace</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Download className="h-4 w-4 text-mint" />
              Signed Downloads
            </CardTitle>
            <CardDescription>Secure, short-lived download links for your files</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Purchases you complete appear here automatically.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" />
              Become a Seller
            </CardTitle>
            <CardDescription>Keep 90% of every verified sale on PixelMart</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild size="sm">
              <Link href="/become-seller">Apply to Sell</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
