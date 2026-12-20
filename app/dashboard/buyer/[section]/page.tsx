import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BuyerDashboardClient } from "@/components/dashboard/BuyerDashboardClient";
import { normalizeRole, requireRole } from "@/lib/auth-server";
import { BUYER_SECTIONS, sectionTab } from "@/lib/dashboard-sections";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ section: string }> };

const TITLES: Record<string, string> = {
  purchases: "My Purchases",
  downloads: "My Downloads",
  reviews: "My Reviews",
  profile: "Profile",
  notifications: "Notifications",
  settings: "Settings",
};

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { section } = await params;
  return { title: TITLES[section] ?? "Buyer Dashboard" };
}

export default async function BuyerSectionPage({ params }: Params) {
  const { section } = await params;
  const tab = sectionTab(BUYER_SECTIONS, section);
  if (!tab) notFound();

  const session = await requireRole(["BUYER"], `/dashboard/buyer/${section}`);
  return (
    <BuyerDashboardClient
      initialTab={tab}
      initialUser={{
        id: session.user.id,
        name: session.user.name || "",
        email: session.user.email,
        role: normalizeRole(session.user.role),
      }}
    />
  );
}
