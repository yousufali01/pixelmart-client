import "server-only";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

export type UserRole = "BUYER" | "SELLER" | "ADMIN";

export interface ServerSessionUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role?: string | null;
  emailVerified?: boolean;
}

export interface ServerSession {
  session: {
    id: string;
    userId: string;
    expiresAt: string;
  };
  user: ServerSessionUser;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://pixelmartserver-three.vercel.app"
).replace(/\/+$/, "");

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

/**
 * Fetches the active Better Auth session from the backend authority using incoming cookies.
 * Never trusts client-provided role claims.
 */
export async function getServerSession(): Promise<ServerSession | null> {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();
    if (!cookieHeader) return null;

    const reqHeaders = await headers();
    const userAgent = reqHeaders.get("user-agent") ?? "";

    const res = await fetch(`${API_URL}/api/auth/get-session`, {
      method: "GET",
      headers: {
        cookie: cookieHeader,
        ...(userAgent ? { "user-agent": userAgent } : {}),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as ServerSession | null;
    if (!data || !data.user || !data.session) return null;
    return data;
  } catch {
    return null;
  }
}

export async function requireAuth(redirectTo?: string): Promise<ServerSession> {
  const session = await getServerSession();
  if (!session) {
    const target = redirectTo ? `/login?redirect=${encodeURIComponent(redirectTo)}` : "/login";
    redirect(target);
  }
  return session;
}

export async function requireRole(
  allowedRoles: UserRole[],
  redirectTo?: string
): Promise<ServerSession> {
  const session = await requireAuth(redirectTo);
  const role = normalizeRole(session.user.role);
  if (!allowedRoles.includes(role)) {
    redirect(getDashboardPath(role));
  }
  return session;
}
