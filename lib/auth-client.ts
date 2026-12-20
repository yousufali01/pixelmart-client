"use client";

import { createAuthClient } from "better-auth/react";

export type UserRole = "BUYER" | "SELLER" | "ADMIN";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role?: string | null;
  emailVerified?: boolean;
}

const getBaseUrl = () => {
  if (typeof window !== "undefined") {
    return window.location.origin.replace(/\/+$/, "");
  }

  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
    /\/+$/,
    "",
  );
};

/**
 * Better Auth React client (v1.7.30).
 * Requests target same-origin `/api/auth/*` which Next.js rewrites to the backend server,
 * preserving first-party session cookies across Vercel deployments.
 */
export const authClient = createAuthClient({
  baseURL: getBaseUrl(),
  fetchOptions: {
    credentials: "include",
  },
  // One session fetch per page load: refetching on every window focus burns
  // the API's per-IP rate limit. Sign-in/out and profile saves still notify.
  sessionOptions: {
    refetchOnWindowFocus: false,
  },
});

export const { signIn, signUp, signOut, useSession } = authClient;

export const isGoogleAuthEnabled =
  process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED !== "false";

/**
 * Normalizes backend role strings to a known role, defaulting to BUYER.
 */
export function normalizeRole(role?: string | null): UserRole {
  const upper = role?.toUpperCase();

  if (upper === "ADMIN") return "ADMIN";
  if (upper === "SELLER") return "SELLER";

  return "BUYER";
}

export function getDashboardPath(role?: string | null): string {
  switch (normalizeRole(role)) {
    case "ADMIN":
      return "/dashboard/admin";

    case "SELLER":
      return "/dashboard/seller";

    case "BUYER":
    default:
      return "/dashboard/buyer";
  }
}
