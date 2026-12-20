import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AdminDashboardClient } from "@/components/dashboard/AdminDashboardClient";
import { requireRole } from "@/lib/auth-server";
import { ADMIN_SECTIONS, sectionTab } from "@/lib/dashboard-sections";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ section: string }> };

const TITLES: Record<string, string> = {
  users: "User Management",
  sellers: "Seller Applications",
  products: "Product Management",
  orders: "Order Management",
  payments: "Payment Management",
  reviews: "Review Management",
  commission: "Commission",
  buyers: "Buyers",
  "seller-accounts": "Sellers",
  approvals: "Product Approvals",
  analytics: "Reports & Analytics",
  notifications: "Notifications",
  profile: "Profile",
  settings: "Settings",
};

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { section } = await params;
  return { title: TITLES[section] ?? "Admin Dashboard" };
}

export default async function AdminSectionPage({ params }: Params) {
  const { section } = await params;
  const tab = sectionTab(ADMIN_SECTIONS, section);
  if (!tab) notFound();

  const session = await requireRole(["ADMIN"], `/dashboard/admin/${section}`);
  return (
    <AdminDashboardClient
      initialTab={tab}
      adminId={session.user.id}
      adminName={session.user.name || session.user.email}
    />
  );
}
