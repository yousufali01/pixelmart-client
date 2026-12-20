"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock3,
  CreditCard,
  Package,
  ShoppingBag,
  Store,
  type LucideIcon,
} from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { UserRole } from "@/lib/auth-client";
import { apiRequest, extractArray, formatDate, formatMoney } from "@/lib/dashboard-api";
import { moderationReason } from "@/lib/moderation";
import { cn } from "@/lib/utils";

/*
 * There is no notification store on the server. This feed is derived from
 * live records the user may already see (moderation queues, product status,
 * orders), each item linking to the page where it can be handled. "Unread"
 * is tracked in this browser only (time the feed was last opened).
 */

type Rec = Record<string, unknown>;

export interface DashboardNotification {
  id: string;
  title: string;
  body?: string;
  href: string;
  icon: LucideIcon;
  tone: "violet" | "amber" | "rose" | "mint";
  /** When the underlying event happened, if known. */
  at?: string;
  /** Needs the user's action — counts as unread until resolved. */
  actionable?: boolean;
}

const seenKey = (role: UserRole) => `pixelmart:notifications-seen:${role}`;

const orderRef = (o: Rec) => {
  const ref = String(o.orderNumber ?? o.id ?? o._id ?? "");
  return /^[a-f0-9]{24}$/i.test(ref) ? ref.slice(-8) : ref;
};

async function list(path: string): Promise<Rec[]> {
  const res = await apiRequest<unknown>(path);
  return extractArray<Rec>(res.data);
}

async function loadFor(role: UserRole): Promise<DashboardNotification[]> {
  if (role === "ADMIN") {
    const [overview, orders] = await Promise.all([
      apiRequest<Rec>("/dashboard/admin").then((r) => r.data ?? {}),
      list("/admin/orders?limit=5").catch(() => []),
    ]);
    const queues = (overview.pendingQueues as Rec | undefined) ?? {};
    const payments = (overview.payments as Rec | undefined) ?? {};
    const items: DashboardNotification[] = [];
    const queue = (id: string, count: number, one: string, many: string, href: string, icon: LucideIcon) => {
      if (count > 0)
        items.push({ id, title: count === 1 ? one : many.replace("{n}", String(count)), href, icon, tone: "amber", actionable: true });
    };
    queue("apps", Number(queues.sellerApplications ?? 0), "1 seller application to review", "{n} seller applications to review", "/dashboard/admin/sellers", Store);
    queue("products", Number(queues.productsPendingReview ?? 0), "1 product awaiting approval", "{n} products awaiting approval", "/dashboard/admin/approvals", Package);
    queue("payments", Number(payments.needsReview ?? 0), "1 payment needs review", "{n} payments need review", "/dashboard/admin/payments", CreditCard);
    for (const o of orders) {
      const buyer = (o.buyer as Rec | undefined)?.name;
      items.push({
        id: `order-${String(o.id ?? o._id)}`,
        title: `New order #${orderRef(o)}`,
        body: `${formatMoney(o.total)}${buyer ? ` · ${String(buyer)}` : ""} · ${String(o.status ?? "")}`,
        href: "/dashboard/admin/orders",
        icon: ShoppingBag,
        tone: "violet",
        at: String(o.createdAt ?? ""),
      });
    }
    return items;
  }

  if (role === "SELLER") {
    const [rejected, pending, sales] = await Promise.all([
      list("/seller/products?status=rejected&limit=10").catch(() => []),
      list("/seller/products?status=pending_review&limit=50").catch(() => []),
      list("/seller/orders?limit=5").catch(() => []),
    ]);
    const items: DashboardNotification[] = rejected.map((p) => ({
      id: `rejected-${String(p.id ?? p._id)}`,
      title: `Rejected: ${String(p.title ?? "Product")}`,
      body: moderationReason(p) || "Edit the product and resubmit it for review.",
      href: "/dashboard/seller/status",
      icon: AlertTriangle,
      tone: "rose" as const,
      at: String(p.updatedAt ?? ""),
      actionable: true,
    }));
    if (pending.length > 0)
      items.push({
        id: "pending",
        title: `${pending.length} product${pending.length === 1 ? "" : "s"} awaiting admin review`,
        href: "/dashboard/seller/status",
        icon: Clock3,
        tone: "amber",
      });
    for (const o of sales) {
      const first = (Array.isArray(o.items) ? (o.items as Rec[]) : [])[0];
      items.push({
        id: `sale-${String(o.id ?? o._id)}`,
        title: `New sale: ${String(first?.title ?? `order #${orderRef(o)}`)}`,
        body: `${String(o.status ?? "")} · ${formatDate(o.paidAt ?? o.createdAt)}`,
        href: "/dashboard/seller/sales",
        icon: ShoppingBag,
        tone: "mint",
        at: String(o.paidAt ?? o.createdAt ?? ""),
      });
    }
    return items;
  }

  const orders = await list("/orders?limit=10");
  return orders.map((o) => {
    const status = String(o.status ?? "").toLowerCase();
    const base = { id: `order-${String(o.id ?? o._id)}`, at: String(o.paidAt ?? o.updatedAt ?? o.createdAt ?? "") };
    if (status === "pending")
      return { ...base, title: `Order #${orderRef(o)} is awaiting payment`, body: formatMoney(o.total), href: "/dashboard/buyer/purchases", icon: CreditCard, tone: "amber" as const, actionable: true };
    if (status.includes("refund"))
      return { ...base, title: `Order #${orderRef(o)} was refunded`, body: formatMoney(o.refundedAmount ?? o.total), href: "/dashboard/buyer/purchases", icon: AlertTriangle, tone: "rose" as const };
    if (["paid", "fulfilled"].includes(status))
      return { ...base, title: `Order #${orderRef(o)} paid — files ready`, body: formatMoney(o.total), href: "/dashboard/buyer/downloads", icon: CheckCircle2, tone: "mint" as const };
    return { ...base, title: `Order #${orderRef(o)} ${status || "updated"}`, href: "/dashboard/buyer/purchases", icon: ShoppingBag, tone: "violet" as const };
  });
}

export function useDashboardNotifications(role: UserRole) {
  const [items, setItems] = React.useState<DashboardNotification[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [seenAt, setSeenAt] = React.useState(0);

  const reload = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await loadFor(role);
      next.sort((a, b) => Number(Boolean(b.actionable)) - Number(Boolean(a.actionable)) || (Date.parse(b.at ?? "") || 0) - (Date.parse(a.at ?? "") || 0));
      setItems(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Notifications could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [role]);

  React.useEffect(() => {
    setSeenAt(Number(window.localStorage.getItem(seenKey(role)) ?? 0));
    void reload();
  }, [role, reload]);

  const isUnread = React.useCallback(
    (n: DashboardNotification) => Boolean(n.actionable) || (Date.parse(n.at ?? "") || 0) > seenAt,
    [seenAt]
  );
  const unread = items.filter(isUnread).length;

  const markSeen = React.useCallback(() => {
    const now = Date.now();
    window.localStorage.setItem(seenKey(role), String(now));
    setSeenAt(now);
  }, [role]);

  return { items, loading, error, unread, isUnread, markSeen, reload };
}

const TONE: Record<DashboardNotification["tone"], string> = {
  violet: "bg-primary/10 text-primary",
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  rose: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  mint: "bg-mint/15 text-[hsl(var(--mint-strong))]",
};

export function NotificationList({
  items,
  loading,
  error,
  isUnread,
  onRetry,
  onNavigate,
  compact = false,
}: {
  items: DashboardNotification[];
  loading: boolean;
  error: string | null;
  isUnread: (n: DashboardNotification) => boolean;
  onRetry?: () => void;
  onNavigate?: () => void;
  compact?: boolean;
}) {
  if (loading)
    return (
      <div className="space-y-3 p-1">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-12 w-full rounded-xl" />
        ))}
      </div>
    );
  if (error)
    return (
      <div className="space-y-3 p-4 text-center text-sm text-destructive">
        <p>{error}</p>
        {onRetry && (
          <Button size="sm" variant="outline" onClick={onRetry}>
            Retry
          </Button>
        )}
      </div>
    );
  if (items.length === 0)
    return (
      <div className="flex flex-col items-center gap-2 p-6 text-center text-sm text-muted-foreground">
        <Bell className="h-5 w-5" />
        You&apos;re all caught up.
      </div>
    );

  return (
    <ul className={cn("space-y-1", compact && "max-h-[360px] overflow-y-auto")}>
      {(compact ? items.slice(0, 8) : items).map((n) => {
        const Icon = n.icon;
        const unread = isUnread(n);
        return (
          <li key={n.id}>
            <Link
              href={n.href}
              onClick={onNavigate}
              className="flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-muted/70"
            >
              <span className={cn("mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", TONE[n.tone])}>
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn("block text-sm", unread ? "font-semibold" : "font-medium text-muted-foreground")}>{n.title}</span>
                {n.body && <span className="block truncate text-xs text-muted-foreground">{n.body}</span>}
                {n.at && Date.parse(n.at) ? (
                  <span className="block text-[11px] text-muted-foreground/80">{formatDate(n.at)}</span>
                ) : null}
              </span>
              {unread && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Full-page notifications section, used by every role's dashboard. */
export function NotificationsPanel({ role }: { role: UserRole }) {
  const { items, loading, error, isUnread, markSeen, reload } = useDashboardNotifications(role);
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
        <div className="space-y-1">
          <CardTitle className="text-base">All notifications</CardTitle>
          <CardDescription>
            Built from your live PixelMart records. Read state is remembered in this browser only.
          </CardDescription>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => void reload()} disabled={loading}>
            Refresh
          </Button>
          <Button size="sm" onClick={markSeen} disabled={loading || items.length === 0}>
            Mark all as read
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <NotificationList items={items} loading={loading} error={error} isUnread={isUnread} onRetry={() => void reload()} />
      </CardContent>
    </Card>
  );
}
