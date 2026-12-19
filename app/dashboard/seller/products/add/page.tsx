import type { Metadata } from "next";

import { SellerDashboardClient } from "@/components/dashboard/SellerDashboardClient";
import { requireRole } from "@/lib/auth-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Add Product" };

export default async function SellerAddProductPage() {
  const session = await requireRole(["SELLER", "ADMIN"], "/dashboard/seller/products/add");
  return (
    <SellerDashboardClient
      initialTab="products"
      openAddProduct
      sellerName={session.user.name || session.user.email}
    />
  );
}
