import "server-only";

import { cache } from "react";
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

type SessionLookup =
  | { state: "ok"; session: ServerSession }
  | { state: "none" }
  | { state: "unavailable"; status?: number };

/** Session lookup failed for a reason other than "not signed in" (rate limit, outage). */
export class SessionUnavailableError extends Error {
  constructor(status?: number) {
    super(
      status === 429
        ? "Too many requests right now. Please wait a moment and try again."
        : "We couldn't verify your session right now. Please try again."
    );
    this.name = "SessionUnavailableError";
  }
}

/**
 * Fetches the active Better Auth session from the backend authority using
 * incoming cookies. Never trusts client-provided role claims. Wrapped in
 * React `cache`, so the layout and page of one request share a single call.
 */
const lookupSession = cache(async (): Promise<SessionLookup> => {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();
    if (!cookieHeader) return { state: "none" };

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

    if (res.status === 429 || res.status >= 500) return { state: "unavailable", status: res.status };
    if (!res.ok) return { state: "none" };
    const data = (await res.json()) as ServerSession | null;
    if (!data || !data.user || !data.session) return { state: "none" };
    return { state: "ok", session: data };
  } catch {
    return { state: "unavailable" };
  }
});

/** The signed-in session, or null (also when the lookup is temporarily unavailable). */
export async function getServerSession(): Promise<ServerSession | null> {
  const result = await lookupSession();
  return result.state === "ok" ? result.session : null;
}

/**
 * Protects server-rendered pages. Signed-out visitors go to login; a rate
 * limit or outage raises an error (shown with a retry by app/error.tsx)
 * instead of looking like a sign-out.
 */
export async function requireAuth(redirectTo?: string): Promise<ServerSession> {
  const result = await lookupSession();
  if (result.state === "unavailable") throw new SessionUnavailableError(result.status);
  if (result.state === "none") {
    const target = redirectTo ? `/login?redirect=${encodeURIComponent(redirectTo)}` : "/login";
    redirect(target);
  }
  return result.session;
}

export async function requireRole(
  allowedRoles: UserRole[],
  redirectTo?: string
): Promise<ServerSession> {
  const session = await requireAuth(redirectTo);
  const role = normalizeRole(session.user.role);
  if (!allowedRoles.includes(role)) {
    // Inside the dashboards, send each role to its own workspace.
    redirect(redirectTo?.startsWith("/dashboard") ? getDashboardPath(role) : "/unauthorized");
  }
  return session;
}
