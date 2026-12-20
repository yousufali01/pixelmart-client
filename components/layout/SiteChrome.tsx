"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

/** Renders the public navbar/footer everywhere except the dashboard app shell. */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) return null;
  return <>{children}</>;
}
