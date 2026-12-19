import { redirect } from "next/navigation";

import { normalizeRole, requireAuth } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

/** Shared /profile entry point: opens the profile section of the signed-in user's dashboard. */
export default async function ProfilePage() {
  const session = await requireAuth("/profile");
  const role = normalizeRole(session.user.role);
  redirect(role === "SELLER" ? "/dashboard/seller/profile" : "/dashboard/buyer/profile");
}
