import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getDashboardPath, getServerSession, normalizeRole } from "@/lib/auth-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Unauthorized" };

export default async function UnauthorizedPage() {
  const session = await getServerSession();
  const dashboard = session ? getDashboardPath(normalizeRole(session.user.role)) : null;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <span className="inline-flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <ShieldAlert className="h-9 w-9" aria-hidden />
      </span>
      <p className="mt-6 font-display text-6xl font-bold tracking-tight text-primary">403</p>
      <h1 className="mt-2 font-display text-2xl font-semibold">You don&apos;t have access to this page</h1>
      <p className="mt-2 max-w-md text-muted-foreground">
        {session
          ? "Your account role doesn't include this area of PixelMart. If you think this is a mistake, contact support."
          : "Please sign in with an account that has access to this area."}
      </p>
      <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
        {dashboard ? (
          <Button asChild>
            <Link href={dashboard}>Go to my dashboard</Link>
          </Button>
        ) : (
          <Button asChild>
            <Link href="/login">Sign in</Link>
          </Button>
        )}
        <Button asChild variant="outline">
          <Link href="/">Back to Home</Link>
        </Button>
      </div>
    </div>
  );
}
