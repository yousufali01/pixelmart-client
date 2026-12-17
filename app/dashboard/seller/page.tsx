import type { Metadata } from "next";

import { SellerDashboardClient } from "@/components/dashboard/SellerDashboardClient";
import { requireRole } from "@/lib/auth-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Seller Dashboard" };

export default async function SellerDashboardPage() {
  const session = await requireRole(["SELLER", "ADMIN"], "/dashboard/seller");

  return <SellerDashboardClient sellerName={session.user.name || session.user.email} />;
}
