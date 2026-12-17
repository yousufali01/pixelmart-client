import { redirect } from "next/navigation";

import { getDashboardPath, requireAuth } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

export default async function DashboardIndexPage() {
  const session = await requireAuth("/dashboard");
  redirect(getDashboardPath(session.user.role));
}
