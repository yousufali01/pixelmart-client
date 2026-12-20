import * as React from "react";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { normalizeRole, requireAuth } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAuth("/dashboard");
  const role = normalizeRole(session.user.role);

  return (
    <DashboardShell
      role={role}
      user={{
        name: session.user.name || "",
        email: session.user.email,
        image: session.user.image ?? null,
      }}
    >
      {children}
    </DashboardShell>
  );
}
