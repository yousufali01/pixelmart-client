import type { Metadata } from "next";
import { BarChart3, PackagePlus, Store } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Seller Dashboard" };

export default async function SellerDashboardPage() {
  const session = await requireRole(["SELLER", "ADMIN"], "/dashboard/seller");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Seller Dashboard
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Signed in as {session.user.name || session.user.email}. Manage your listings, sales, and
          90% creator earnings.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <PackagePlus className="h-4 w-4 text-primary" />
              Your Products
            </CardTitle>
            <CardDescription>Submit and manage digital assets for review</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Backend-verified seller permissions active.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4 text-mint" />
              Revenue &amp; Payouts
            </CardTitle>
            <CardDescription>90% share on every completed order</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Live sales analytics sync from the PixelMart server.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Store className="h-4 w-4 text-primary" />
              Store Profile
            </CardTitle>
            <CardDescription>Customize your public creator storefront</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Only approved sellers and admins can access this route.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
