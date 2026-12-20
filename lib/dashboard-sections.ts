import * as React from "react";

/**
 * URL segment → dashboard tab id. These give every dashboard section the
 * route the assignment names (e.g. /dashboard/buyer/purchases), so sections
 * survive refresh, direct links and back/forward.
 */
export const BUYER_SECTIONS = {
  purchases: "orders",
  downloads: "downloads",
  reviews: "reviews",
  notifications: "notifications",
  profile: "profile",
  settings: "settings",
} as const;

export const SELLER_SECTIONS = {
  products: "products",
  status: "status",
  sales: "orders",
  earnings: "earnings",
  reviews: "reviews",
  analytics: "analytics",
  notifications: "notifications",
  profile: "profile",
  settings: "settings",
} as const;

export const ADMIN_SECTIONS = {
  users: "users",
  buyers: "buyers",
  "seller-accounts": "seller-accounts",
  sellers: "sellers",
  products: "products",
  approvals: "approvals",
  orders: "orders",
  payments: "payments",
  reviews: "reviews",
  commission: "commission",
  analytics: "analytics",
  notifications: "notifications",
  profile: "profile",
  settings: "settings",
} as const;

export type SectionMap = Readonly<Record<string, string>>;

/** Fired by the dashboard sidebar after it pushes a section route itself. */
export const DASHBOARD_NAV_EVENT = "pixelmart:dashboard-nav";

/** True when `path` is a tab route that the mounted dashboard client renders. */
export function isTabPath(base: string, map: SectionMap, path: string): boolean {
  if (path === base) return true;
  if (!path.startsWith(`${base}/`)) return false;
  const rest = path.slice(base.length + 1);
  return !rest.includes("/") && sectionTab(map, rest) !== undefined;
}

export function sectionTab(map: SectionMap, segment: string): string | undefined {
  return Object.prototype.hasOwnProperty.call(map, segment) ? map[segment] : undefined;
}

function tabPath(base: string, map: SectionMap, tab: string, defaultTab: string): string {
  if (tab === defaultTab) return base;
  const segment = Object.entries(map).find(([, id]) => id === tab)?.[0];
  return segment ? `${base}/${segment}` : base;
}

/** Tab state that mirrors the URL: switching tabs pushes the section route. */
export function useDashboardTab(
  base: string,
  map: SectionMap,
  defaultTab: string,
  initialTab?: string
): [string, (tab: string) => void] {
  const [tab, setTab] = React.useState(initialTab ?? defaultTab);

  const change = React.useCallback(
    (next: string) => {
      setTab(next);
      const path = tabPath(base, map, next, defaultTab);
      if (window.location.pathname !== path) window.history.pushState(null, "", path);
    },
    [base, map, defaultTab]
  );

  React.useEffect(() => {
    const onPop = () => {
      const rest = window.location.pathname.startsWith(`${base}/`)
        ? window.location.pathname.slice(base.length + 1).split("/")[0]
        : "";
      setTab(sectionTab(map, rest) ?? defaultTab);
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener(DASHBOARD_NAV_EVENT, onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener(DASHBOARD_NAV_EVENT, onPop);
    };
  }, [base, map, defaultTab]);

  return [tab, change];
}
