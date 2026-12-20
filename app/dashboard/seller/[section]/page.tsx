import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SellerDashboardClient } from "@/components/dashboard/SellerDashboardClient";
import { requireRole } from "@/lib/auth-server";
import { SELLER_SECTIONS, sectionTab } from "@/lib/dashboard-sections";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ section: string }> };

const TITLES: Record<string, string> = {
  products: "My Products",
  sales: "Sales",
  earnings: "Earnings",
  reviews: "Product Reviews",
  profile: "Seller Profile",
  status: "Product Status",
  analytics: "Analytics",
  notifications: "Notifications",
  settings: "Settings",
};

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { section } = await params;
  return { title: TITLES[section] ?? "Seller Dashboard" };
}

export default async function SellerSectionPage({ params }: Params) {
  const { section } = await params;
  const tab = sectionTab(SELLER_SECTIONS, section);
  if (!tab) notFound();

  const session = await requireRole(["SELLER"], `/dashboard/seller/${section}`);
  return <SellerDashboardClient initialTab={tab} sellerName={session.user.name || session.user.email} />;
}
