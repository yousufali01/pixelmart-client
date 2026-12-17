import * as React from "react";
import Link from "next/link";
import { LayoutDashboard, Shield, Store, User } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { normalizeRole, requireAuth } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAuth("/dashboard");
  const role = normalizeRole(session.user.role);

  const links = [
    { href: "/dashboard/buyer", label: "Buyer Overview", icon: User, roles: ["BUYER", "SELLER", "ADMIN"] },
    { href: "/dashboard/seller", label: "Seller Studio", icon: Store, roles: ["SELLER", "ADMIN"] },
    { href: "/dashboard/admin", label: "Admin Console", icon: Shield, roles: ["ADMIN"] },
  ].filter((item) => item.roles.includes(role));

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-card">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <LayoutDashboard className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <p className="font-display text-sm font-semibold">
                {session.user.name || session.user.email}
              </p>
              <Badge variant="violet">{role}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">{session.user.email}</p>
          </div>
        </div>

        <nav aria-label="Dashboard" className="flex flex-wrap items-center gap-2">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </Link>
          ))}
        </nav>
      </div>

      {children}
    </div>
  );
}
