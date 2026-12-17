import type { Metadata } from "next";

import { BuyerDashboardClient } from "@/components/dashboard/BuyerDashboardClient";
import { normalizeRole, requireRole } from "@/lib/auth-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Buyer Dashboard" };

export default async function BuyerDashboardPage() {
  const session = await requireRole(["BUYER", "SELLER", "ADMIN"], "/dashboard/buyer");

  return (
    <BuyerDashboardClient
      initialUser={{
        id: session.user.id,
        name: session.user.name || "",
        email: session.user.email,
        role: normalizeRole(session.user.role),
      }}
    />
  );
}
