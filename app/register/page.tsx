import * as React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";

import { RegisterForm } from "@/components/auth/RegisterForm";
import { Logo } from "@/components/brand/Logo";
import { getDashboardPath, getServerSession } from "@/lib/auth-server";
import { getSafeRedirect } from "@/lib/redirect";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Register",
  description: "Create a free PixelMart Buyer account to purchase, download, and review digital products.",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const session = await getServerSession();
  if (session) {
    // Already signed in: continue to the page that asked for login (e.g. checkout).
    const { redirect: target } = await searchParams;
    redirect(getSafeRedirect(target) ?? getDashboardPath(session.user.role));
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] w-full max-w-6xl items-center px-4 py-12 sm:px-6">
      <div className="grid w-full grid-cols-1 overflow-hidden rounded-3xl border border-border/70 bg-card shadow-card lg:grid-cols-2">
        {/* Brand panel */}
        <div className="hidden flex-col justify-between bg-navy p-10 text-white lg:flex">
          <Logo href="/" tone="dark" />
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-mint">
              <Sparkles className="h-3.5 w-3.5" />
              Start as a Buyer
            </span>
            <h1 className="font-display text-3xl font-bold leading-tight">
              Join <span className="text-mint">PixelMart</span> today
            </h1>
            <p className="text-sm leading-relaxed text-white/70">
              Create your account to buy verified UI kits, Next.js templates, and 3D assets. Every
              new account starts with the Buyer role — you can apply to become a Seller anytime.
            </p>
          </div>
          <p className="text-xs text-white/50">
            Protected by Better Auth session cookies and server-enforced role permissions.
          </p>
        </div>

        {/* Form panel */}
        <div className="p-6 sm:p-10">
          <div className="mb-6 space-y-1.5">
            <h2 className="font-display text-2xl font-bold tracking-tight">Create your account</h2>
            <p className="text-sm text-muted-foreground">
              Sign up in seconds with a strong password or Google.
            </p>
          </div>
          <React.Suspense
            fallback={<div className="h-80 animate-pulse rounded-xl bg-muted/50" />}
          >
            <RegisterForm />
          </React.Suspense>
        </div>
      </div>
    </div>
  );
}
