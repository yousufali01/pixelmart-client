import type { Metadata } from "next";

import { AdminDashboardClient } from "@/components/dashboard/AdminDashboardClient";
import { requireRole } from "@/lib/auth-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin Dashboard" };

export default async function AdminDashboardPage() {
  const session = await requireRole(["ADMIN"], "/dashboard/admin");

  return <AdminDashboardClient adminId={session.user.id} adminName={session.user.name || session.user.email} />;
}
