import type { Metadata } from "next";
import { ShieldCheck, Users, CheckSquare } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin Dashboard" };

export default async function AdminDashboardPage() {
  const session = await requireRole(["ADMIN"], "/dashboard/admin");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Admin Console
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Authorized administrator: {session.user.name || session.user.email}. Platform moderation
          and role management.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CheckSquare className="h-4 w-4 text-primary" />
              Product Moderation
            </CardTitle>
            <CardDescription>Approve or reject pending creator submissions</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Enforced server-side by the backend authority.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4 text-mint" />
              Seller Applications
            </CardTitle>
            <CardDescription>Review and promote verified creators</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Role changes are persisted exclusively on the backend.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Security &amp; Orders
            </CardTitle>
            <CardDescription>Audit orders, refunds, and platform health</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Only ADMIN sessions can render this page.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
