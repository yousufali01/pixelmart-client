"use client";

import * as React from "react";
import Link from "next/link";
import {
  Archive,
  ArrowRight,
  Clock3,
  Package,
  Receipt,
  UserRound,
  Ban,
  Check,
  CheckSquare,
  CreditCard,
  Eye,
  EyeOff,
  Loader2,
  MessageSquareWarning,
  Percent,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trash2,
  Users,
  X,
} from "lucide-react";

import { DashboardDialog } from "@/components/dashboard/DashboardDialog";
import { DataTable, type ColumnDef } from "@/components/dashboard/DataTable";
import { AccountSettings } from "@/components/dashboard/AccountSettings";
import { BarList, CATEGORY_CLASS, DonutChart, STATUS_CLASS, TrendChart, lastMonthTrend } from "@/components/dashboard/Charts";
import { NotificationsPanel } from "@/components/dashboard/Notifications";
import { StatCard } from "@/components/dashboard/StatCard";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ADMIN_SECTIONS, useDashboardTab } from "@/lib/dashboard-sections";
import {
  ApiError,
  apiRequest,
  extractArray,
  formatDate,
  formatMoney,
  getId,
} from "@/lib/dashboard-api";
import {
  MIN_REJECTION_REASON_LENGTH,
  PRODUCT_STATUSES,
  PRODUCT_STATUS_LABELS,
  type ProductStatus,
  moderationReason,
  normalizeProductStatus,
  rejectionReasonError,
} from "@/lib/moderation";
import { emptyMonths, fetchAllPages, lowerStatus, monthLabel } from "@/lib/seller-dashboard";
import { cn } from "@/lib/utils";
import { useToast } from "@/providers/ToastProvider";

type ProductFilter = ProductStatus | "all";
const PRODUCT_FILTERS: ProductFilter[] = ["pending_review", "approved", "rejected", "archived", "draft", "all"];

type RecordItem = Record<string, unknown>;

/** Backend values (User.role / User.status / Order.status / Payment.status / Review.status). */
const USER_ROLES = ["buyer", "seller", "admin"] as const;
const USER_STATUSES = ["active", "suspended"] as const;
const APPLICATION_STATUSES = ["pending", "approved", "rejected", "withdrawn"] as const;
const ORDER_STATUSES = ["pending", "paid", "failed", "cancelled", "refunded", "partially_refunded"] as const;
const PAYMENT_STATUSES = ["requires_payment", "succeeded", "failed", "expired", "refunded", "partially_refunded"] as const;
const REVIEW_STATUSES = ["published", "hidden"] as const;
/** The backend's fixed platform fee (orderService / dashboardService use 10%). */
const FIXED_COMMISSION_PERCENT = 10;

const selectClass =
  "h-9 rounded-xl border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";
const textareaClass =
  "w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

const isRouteMissing = (err: unknown) =>
  err instanceof ApiError && err.status === 404 && /route not found/i.test(err.message);
const errText = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);
const label = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

/** Human order number, or the last 8 characters of the id when there is none. */
function orderNo(row: Record<string, unknown>, fallbackId: unknown = row.id ?? row._id): string {
  return row.orderNumber ? String(row.orderNumber) : String(fallbackId ?? "").slice(-8);
}

/** Provider reference as the server sends it: already masked (e.g. "pi_…4242"). */
function refOf(p: Record<string, unknown>): string {
  return String(p.paymentIntentRef ?? p.checkoutRef ?? "—");
}

/**
 * Confirmation dialog shared by user, application, payment and review actions.
 * `reasonRule` returns an error message for the entered reason, or null.
 */
interface ReasonDialogState {
  key: string;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  reasonRule?: (reason: string) => string | null;
  amount?: { max: number; label: string };
  run: (input: { reason: string; amount?: number }) => Promise<void>;
}

/** At least 10 characters and 2 words, for review moderation and refunds. */
function shortReasonError(reason: string): string | null {
  const r = reason.trim();
  if (r.length < 10) return "Please give a reason of at least 10 characters.";
  if (r.length > 500) return "Keep the reason under 500 characters.";
  if ((r.match(/\p{L}{2,}/gu) ?? []).length < 2) return "Please describe the reason in words.";
  return null;
}

export function AdminDashboardClient({
  adminId,
  adminName,
  initialTab,
}: {
  adminId?: string;
  adminName: string;
  /** Tab opened by a section route such as /dashboard/admin/users. */
  initialTab?: string;
}) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useDashboardTab("/dashboard/admin", ADMIN_SECTIONS, "overview", initialTab);
  /** Sidebar shortcuts that open an existing view with a preset filter. */
  const view = ({ buyers: "users", "seller-accounts": "users", approvals: "products" } as Record<string, string>)[activeTab] ?? activeTab;

  // Overview
  const [overview, setOverview] = React.useState<RecordItem | null>(null);
  const [overviewLoading, setOverviewLoading] = React.useState(true);

  // Users
  const [users, setUsers] = React.useState<RecordItem[]>([]);
  const [usersLoading, setUsersLoading] = React.useState(true);
  const [usersError, setUsersError] = React.useState<string | null>(null);
  const [userQuery, setUserQuery] = React.useState("");
  const [userSearch, setUserSearch] = React.useState("");
  const [userRole, setUserRole] = React.useState("all");
  const [userStatus, setUserStatus] = React.useState("all");

  // Seller Applications
  const [applications, setApplications] = React.useState<RecordItem[]>([]);
  const [appsLoading, setAppsLoading] = React.useState(true);
  const [appsError, setAppsError] = React.useState<string | null>(null);
  const [appStatus, setAppStatus] = React.useState("pending");
  const [pendingApps, setPendingApps] = React.useState<number | null>(null);

  // Product Approvals
  const [products, setProducts] = React.useState<RecordItem[]>([]);
  const [productsLoading, setProductsLoading] = React.useState(true);
  const [productsError, setProductsError] = React.useState<string | null>(null);
  const [productFilter, setProductFilter] = React.useState<ProductFilter>("pending_review");
  const [productCounts, setProductCounts] = React.useState<Record<string, number> | null>(null);

  // Orders
  const [orders, setOrders] = React.useState<RecordItem[]>([]);
  const [ordersLoading, setOrdersLoading] = React.useState(true);
  const [ordersError, setOrdersError] = React.useState<string | null>(null);
  const [ordersUnavailable, setOrdersUnavailable] = React.useState(false);
  const [orderQuery, setOrderQuery] = React.useState("");
  const [orderSearch, setOrderSearch] = React.useState("");
  const [orderStatus, setOrderStatus] = React.useState("all");
  const [orderFrom, setOrderFrom] = React.useState("");
  const [orderTo, setOrderTo] = React.useState("");
  const [orderDetail, setOrderDetail] = React.useState<RecordItem | null>(null);
  const [orderDetailLoading, setOrderDetailLoading] = React.useState(false);
  const [orderDetailError, setOrderDetailError] = React.useState<string | null>(null);

  // Payments
  const [payments, setPayments] = React.useState<RecordItem[]>([]);
  const [paymentsLoading, setPaymentsLoading] = React.useState(true);
  const [paymentsError, setPaymentsError] = React.useState<string | null>(null);
  const [paymentsUnavailable, setPaymentsUnavailable] = React.useState(false);
  const [paymentStatus, setPaymentStatus] = React.useState("all");
  const [paymentQuery, setPaymentQuery] = React.useState("");
  const [paymentSearch, setPaymentSearch] = React.useState("");
  const [paymentNeedsReview, setPaymentNeedsReview] = React.useState(false);
  const [paymentDetail, setPaymentDetail] = React.useState<RecordItem | null>(null);

  // Commission (read-only)
  const [commission, setCommission] = React.useState<RecordItem | null>(null);
  const [commissionLoading, setCommissionLoading] = React.useState(true);

  // Reviews Moderation
  const [reviews, setReviews] = React.useState<RecordItem[]>([]);
  const [reviewsLoading, setReviewsLoading] = React.useState(true);
  const [reviewsError, setReviewsError] = React.useState<string | null>(null);
  const [reviewStatus, setReviewStatus] = React.useState("all");
  const [reviewRating, setReviewRating] = React.useState("all");

  // Product moderation modals
  const [rejectTarget, setRejectTarget] = React.useState<RecordItem | null>(null);
  const [rejectReason, setRejectReason] = React.useState("");
  const [rejectTouched, setRejectTouched] = React.useState(false);
  const [rejectError, setRejectError] = React.useState<string | null>(null);
  const [archiveTarget, setArchiveTarget] = React.useState<RecordItem | null>(null);
  const [archiveReason, setArchiveReason] = React.useState("");
  const [deleteTarget, setDeleteTarget] = React.useState<RecordItem | null>(null);
  const [dialogError, setDialogError] = React.useState<string | null>(null);
  const [actionBusyId, setActionBusyId] = React.useState<string | null>(null);

  // Shared reason / confirmation dialog
  const [reasonDialog, setReasonDialog] = React.useState<ReasonDialogState | null>(null);
  const [reasonText, setReasonText] = React.useState("");
  const [reasonAmount, setReasonAmount] = React.useState("");
  const [reasonTouched, setReasonTouched] = React.useState(false);
  const [reasonBusy, setReasonBusy] = React.useState(false);
  const [reasonError, setReasonError] = React.useState<string | null>(null);

  const prevTab = React.useRef<string | null>(null);
  React.useEffect(() => {
    const prev = prevTab.current;
    prevTab.current = activeTab;
    if (activeTab === "buyers") setUserRole("buyer");
    else if (activeTab === "seller-accounts") setUserRole("seller");
    else if (activeTab === "users" && (prev === "buyers" || prev === "seller-accounts")) setUserRole("all");
    if (activeTab === "approvals") setProductFilter("pending_review");
    else if (activeTab === "products" && prev !== "products") setProductFilter("all");
  }, [activeTab]);

  // Overview: newest seller accounts (GET /admin/users?role=seller, newest first).
  const [recentSellers, setRecentSellers] = React.useState<RecordItem[]>([]);
  const [recentSellersLoading, setRecentSellersLoading] = React.useState(true);
  const [recentSellersError, setRecentSellersError] = React.useState<string | null>(null);
  const loadRecentSellers = React.useCallback(async () => {
    setRecentSellersLoading(true);
    setRecentSellersError(null);
    try {
      const res = await apiRequest<unknown>("/admin/users?role=seller&limit=5");
      setRecentSellers(extractArray<RecordItem>(res.data).slice(0, 5));
    } catch (err) {
      setRecentSellersError(errText(err, "Failed to load recent sellers."));
    } finally {
      setRecentSellersLoading(false);
    }
  }, []);
  React.useEffect(() => void loadRecentSellers(), [loadRecentSellers]);

  /* ------------------------------------------------------------ loaders */

  const [overviewError, setOverviewError] = React.useState<string | null>(null);

  const loadOverview = React.useCallback(async () => {
    setOverviewLoading(true);
    try {
      const res = await apiRequest<RecordItem>("/dashboard/admin");
      setOverview(res.data ?? null);
      setOverviewError(null);
    } catch (err) {
      setOverview(null);
      setOverviewError(errText(err, "Failed to load platform analytics."));
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  const loadUsers = React.useCallback(async () => {
    setUsersLoading(true);
    setUsersError(null);
    try {
      const params = new URLSearchParams();
      if (userSearch) params.set("q", userSearch);
      if (userRole !== "all") params.set("role", userRole);
      if (userStatus !== "all") params.set("status", userStatus);
      setUsers(await fetchAllPages(`/admin/users${params.size ? `?${params}` : ""}`));
    } catch (err) {
      setUsersError(errText(err, "Failed to load users."));
    } finally {
      setUsersLoading(false);
    }
  }, [userSearch, userRole, userStatus]);

  const loadApplications = React.useCallback(async () => {
    setAppsLoading(true);
    setAppsError(null);
    try {
      const params = appStatus === "all" ? "" : `?status=${appStatus}`;
      const [list, pending] = await Promise.all([
        fetchAllPages(`/seller-applications${params}`),
        apiRequest<unknown>("/seller-applications?status=pending&limit=1"),
      ]);
      setApplications(list);
      const counts = pending.meta?.statusCounts as Record<string, number> | undefined;
      setPendingApps(Number(counts?.pending ?? pending.meta?.total ?? extractArray(pending.data).length));
    } catch (err) {
      setAppsError(errText(err, "Failed to load seller applications."));
    } finally {
      setAppsLoading(false);
    }
  }, [appStatus]);

  const loadProducts = React.useCallback(async () => {
    setProductsLoading(true);
    setProductsError(null);
    try {
      const params = new URLSearchParams({ limit: "50" });
      if (productFilter !== "all") params.set("status", productFilter);
      const res = await apiRequest<unknown>(`/admin/products?${params.toString()}`);
      setProducts(extractArray(res.data));
      const counts = res.meta?.statusCounts;
      setProductCounts(counts ?? null);
    } catch (err) {
      setProductsError(errText(err, "Failed to load products."));
    } finally {
      setProductsLoading(false);
    }
  }, [productFilter]);

  const loadOrders = React.useCallback(async () => {
    setOrdersLoading(true);
    setOrdersError(null);
    try {
      const params = new URLSearchParams();
      if (orderSearch) params.set("q", orderSearch);
      if (orderStatus !== "all") params.set("status", orderStatus);
      if (orderFrom) params.set("from", new Date(`${orderFrom}T00:00:00`).toISOString());
      if (orderTo) params.set("to", new Date(`${orderTo}T23:59:59.999`).toISOString());
      setOrders(await fetchAllPages(`/admin/orders${params.size ? `?${params}` : ""}`, 10));
      setOrdersUnavailable(false);
    } catch (err) {
      if (isRouteMissing(err)) {
        setOrdersUnavailable(true);
        setOrders([]);
      } else {
        setOrdersError(errText(err, "Failed to load orders."));
      }
    } finally {
      setOrdersLoading(false);
    }
  }, [orderSearch, orderStatus, orderFrom, orderTo]);

  const loadPayments = React.useCallback(async () => {
    setPaymentsLoading(true);
    setPaymentsError(null);
    try {
      const params = new URLSearchParams();
      if (paymentSearch) params.set("q", paymentSearch);
      if (paymentStatus !== "all") params.set("status", paymentStatus);
      if (paymentNeedsReview) params.set("needsReview", "true");
      setPayments(await fetchAllPages(`/admin/payments${params.size ? `?${params}` : ""}`, 10));
      setPaymentsUnavailable(false);
    } catch (err) {
      if (isRouteMissing(err)) {
        setPaymentsUnavailable(true);
        setPayments([]);
      } else {
        setPaymentsError(errText(err, "Failed to load payments."));
      }
    } finally {
      setPaymentsLoading(false);
    }
  }, [paymentSearch, paymentStatus, paymentNeedsReview]);

  const loadCommission = React.useCallback(async () => {
    setCommissionLoading(true);
    try {
      const res = await apiRequest<RecordItem>("/admin/commission");
      setCommission(res.data ?? null);
    } catch {
      // No endpoint: the fixed backend rate is shown read-only.
      setCommission(null);
    } finally {
      setCommissionLoading(false);
    }
  }, []);

  const loadReviews = React.useCallback(async () => {
    setReviewsLoading(true);
    setReviewsError(null);
    try {
      const params = new URLSearchParams();
      if (reviewStatus !== "all") params.set("status", reviewStatus);
      if (reviewRating !== "all") params.set("rating", reviewRating);
      setReviews(await fetchAllPages(`/admin/reviews${params.size ? `?${params}` : ""}`, 10));
    } catch (err) {
      setReviewsError(errText(err, "Failed to load reviews."));
    } finally {
      setReviewsLoading(false);
    }
  }, [reviewStatus, reviewRating]);

  React.useEffect(() => void loadOverview(), [loadOverview]);
  React.useEffect(() => void loadUsers(), [loadUsers]);
  React.useEffect(() => void loadApplications(), [loadApplications]);
  React.useEffect(() => void loadProducts(), [loadProducts]);
  React.useEffect(() => void loadOrders(), [loadOrders]);
  React.useEffect(() => void loadPayments(), [loadPayments]);
  React.useEffect(() => void loadCommission(), [loadCommission]);
  React.useEffect(() => void loadReviews(), [loadReviews]);

  /* ------------------------------------------------------------ reason dialog */

  const openReasonDialog = (state: ReasonDialogState) => {
    setReasonDialog(state);
    setReasonText("");
    setReasonAmount(state.amount ? String(state.amount.max) : "");
    setReasonTouched(false);
    setReasonError(null);
  };

  const reasonProblem = reasonDialog?.reasonRule ? reasonDialog.reasonRule(reasonText) : null;
  const amountProblem = (() => {
    if (!reasonDialog?.amount) return null;
    const n = Number(reasonAmount);
    if (!Number.isFinite(n) || n <= 0) return "Enter an amount greater than 0.";
    if (n > reasonDialog.amount.max + 1e-9) return `The most you can refund is ${formatMoney(reasonDialog.amount.max)}.`;
    return null;
  })();

  const submitReasonDialog = async () => {
    if (!reasonDialog) return;
    setReasonTouched(true);
    if (reasonProblem || amountProblem) return;
    setReasonBusy(true);
    setReasonError(null);
    try {
      await reasonDialog.run({
        reason: reasonText.trim(),
        amount: reasonDialog.amount ? Math.round(Number(reasonAmount) * 100) / 100 : undefined,
      });
      setReasonDialog(null);
    } catch (err) {
      setReasonError(errText(err, "The action failed."));
    } finally {
      setReasonBusy(false);
    }
  };

  /* ------------------------------------------------------------ users */

  const isSelf = (row: RecordItem) => Boolean(adminId) && getId(row) === adminId;

  const confirmStatusChange = (row: RecordItem) => {
    const suspended = lowerStatus(row.status) === "suspended";
    const name = String(row.name || row.email || "this user");
    openReasonDialog({
      key: `user:${getId(row)}`,
      title: suspended ? "Reactivate account" : "Suspend account",
      description: suspended
        ? `${name} will be able to sign in and use PixelMart again.`
        : `${name} will be signed out of protected pages and blocked from signing in, buying or selling until reactivated.`,
      confirmLabel: suspended ? "Reactivate" : "Suspend",
      destructive: !suspended,
      reasonLabel: suspended ? undefined : "Reason (optional, kept on the account)",
      reasonPlaceholder: "e.g. Repeated chargebacks reported by sellers.",
      run: async ({ reason }) => {
        await apiRequest(`/admin/users/${encodeURIComponent(getId(row))}`, {
          method: "PATCH",
          body: JSON.stringify(suspended ? { status: "active" } : { status: "suspended", ...(reason ? { reason } : {}) }),
        });
        toast.success(suspended ? "Account reactivated" : "Account suspended", name);
        await Promise.all([loadUsers(), loadOverview()]);
      },
    });
  };

  const confirmRoleChange = (row: RecordItem, role: string) => {
    const current = lowerStatus(row.role);
    if (role === current) return;
    const name = String(row.name || row.email || "this user");
    openReasonDialog({
      key: `role:${getId(row)}`,
      title: "Change role",
      description: `Change ${name} from ${current || "unknown"} to ${role}?${
        role === "admin" ? " Admins get full control of the platform." : ""
      }${current === "seller" ? " Their products stay in the catalog." : ""}`,
      confirmLabel: `Make ${role}`,
      destructive: current === "admin",
      run: async () => {
        await apiRequest(`/admin/users/${encodeURIComponent(getId(row))}`, {
          method: "PATCH",
          body: JSON.stringify({ role }),
        });
        toast.success("Role updated", `${name} is now ${role === "admin" ? "an" : "a"} ${role}.`);
        await Promise.all([loadUsers(), loadOverview()]);
      },
    });
  };

  /* ------------------------------------------------------------ seller applications */

  const confirmApplication = (row: RecordItem, decision: "approve" | "reject") => {
    const shop = String(row.shopName ?? row.storeName ?? "this shop");
    openReasonDialog({
      key: `app:${getId(row)}`,
      title: decision === "approve" ? "Approve seller application" : "Reject seller application",
      description:
        decision === "approve"
          ? `"${shop}" becomes a seller store and the applicant gets seller access.`
          : `Tell the applicant why "${shop}" was not approved. They will see this reason.`,
      confirmLabel: decision === "approve" ? "Approve" : "Reject application",
      destructive: decision === "reject",
      reasonLabel: decision === "approve" ? "Note for the applicant (optional)" : "Rejection reason (required)",
      reasonPlaceholder:
        decision === "approve"
          ? "e.g. Welcome aboard! Please add a shop logo."
          : "e.g. The portfolio links don't show any original digital products yet.",
      reasonRule: decision === "reject" ? rejectionReasonError : undefined,
      run: async ({ reason }) => {
        await apiRequest(`/seller-applications/${encodeURIComponent(getId(row))}/${decision}`, {
          method: "POST",
          body: JSON.stringify(reason ? { note: reason } : {}),
        });
        toast.success(decision === "approve" ? "Application approved" : "Application rejected", shop);
        await Promise.all([loadApplications(), loadUsers(), loadOverview()]);
      },
    });
  };

  /* ------------------------------------------------------------ products (unchanged flow) */

  /** Runs one moderation call; errors surface as a toast (or in the open dialog). */
  const runProductAction = async (
    productId: string,
    request: () => Promise<unknown>,
    success: { title: string; description?: string },
    { inDialog = false }: { inDialog?: boolean } = {}
  ): Promise<boolean> => {
    setActionBusyId(productId);
    setDialogError(null);
    try {
      await request();
      toast.success(success.title, success.description);
      await Promise.all([loadProducts(), loadOverview()]);
      return true;
    } catch (err) {
      const message = errText(err, "Moderation action failed.");
      if (inDialog) setDialogError(message);
      else toast.error("Action failed", message);
      return false;
    } finally {
      setActionBusyId(null);
    }
  };

  const titleOf = (row: RecordItem) => String(row.title ?? "Product");

  const handleApproveProduct = (row: RecordItem) =>
    runProductAction(
      getId(row),
      () => apiRequest(`/admin/products/${getId(row)}/approve`, { method: "POST", body: JSON.stringify({}) }),
      { title: "Product approved", description: `"${titleOf(row)}" is now live in the marketplace.` }
    );

  const openRejectDialog = (row: RecordItem) => {
    setRejectTarget(row);
    setRejectReason("");
    setRejectTouched(false);
    setRejectError(null);
    setDialogError(null);
  };

  const handleRejectProduct = async () => {
    if (!rejectTarget) return;
    setRejectTouched(true);
    const problem = rejectionReasonError(rejectReason);
    setRejectError(problem);
    if (problem) return;
    const row = rejectTarget;
    const done = await runProductAction(
      getId(row),
      () =>
        apiRequest(`/admin/products/${getId(row)}/reject`, {
          method: "POST",
          body: JSON.stringify({ reason: rejectReason.trim() }),
        }),
      { title: "Product rejected", description: `The seller can see your reason for "${titleOf(row)}".` },
      { inDialog: true }
    );
    if (done) {
      setRejectTarget(null);
      setRejectReason("");
    }
  };

  const handleArchiveProduct = async () => {
    if (!archiveTarget) return;
    const row = archiveTarget;
    const reason = archiveReason.trim();
    const done = await runProductAction(
      getId(row),
      () =>
        apiRequest(`/admin/products/${getId(row)}/archive`, {
          method: "POST",
          body: JSON.stringify(reason ? { reason } : {}),
        }),
      { title: "Product archived", description: `"${titleOf(row)}" is hidden from the marketplace.` },
      { inDialog: true }
    );
    if (done) {
      setArchiveTarget(null);
      setArchiveReason("");
    }
  };

  const handleDeleteProduct = async () => {
    if (!deleteTarget) return;
    const row = deleteTarget;
    const done = await runProductAction(
      getId(row),
      () => apiRequest(`/admin/products/${getId(row)}`, { method: "DELETE" }),
      { title: "Product deleted", description: `"${titleOf(row)}" was permanently removed.` },
      { inDialog: true }
    );
    if (done) setDeleteTarget(null);
  };

  /* ------------------------------------------------------------ orders & payments */

  const openOrder = async (row: RecordItem) => {
    setOrderDetail(row);
    setOrderDetailError(null);
    setOrderDetailLoading(true);
    try {
      const res = await apiRequest<RecordItem>(`/admin/orders/${encodeURIComponent(getId(row))}`);
      setOrderDetail(res.data ?? row);
    } catch (err) {
      // Keep the list row; the detail endpoint only adds item and seller detail.
      if (!isRouteMissing(err)) setOrderDetailError(errText(err, "Failed to load order details."));
    } finally {
      setOrderDetailLoading(false);
    }
  };

  const refundable = (p: RecordItem) => {
    const status = lowerStatus(p.status);
    const refunded = Number(p.refundedAmount ?? (p.refund as RecordItem | undefined)?.amount ?? 0);
    return ["succeeded", "partially_refunded"].includes(status) ? Math.max(0, Number(p.amount ?? 0) - refunded) : 0;
  };

  const confirmRefund = (p: RecordItem) => {
    const max = Math.round(refundable(p) * 100) / 100;
    openReasonDialog({
      key: `refund:${getId(p)}`,
      title: "Refund payment",
      description: `Refunds through Stripe to the buyer's original payment method and revokes their downloads for refunded items. This can't be undone.`,
      confirmLabel: "Issue refund",
      destructive: true,
      reasonLabel: "Refund reason (required)",
      reasonPlaceholder: "e.g. Buyer reported the archive is corrupted and the seller agreed.",
      reasonRule: shortReasonError,
      amount: { max, label: "Amount to refund" },
      run: async ({ reason, amount }) => {
        await apiRequest(`/admin/payments/${encodeURIComponent(getId(p))}/refund`, {
          method: "POST",
          body: JSON.stringify(amount !== undefined && amount < max ? { amount, reason } : { reason }),
        });
        toast.success("Refund issued", `${formatMoney(amount ?? max)} will be returned to the buyer.`);
        setPaymentDetail(null);
        await Promise.all([loadPayments(), loadOrders(), loadOverview()]);
      },
    });
  };

  /* ------------------------------------------------------------ reviews */

  const confirmReview = (row: RecordItem, action: "hide" | "publish" | "delete") => {
    const prod = row.product as RecordItem | undefined;
    const what = `${String(row.rating ?? "")}★ review on "${String(prod?.title ?? "a product")}"`;
    const copy = {
      hide: { title: "Hide review", confirm: "Hide review", desc: `The ${what} will be hidden from buyers and removed from the product rating.` },
      publish: { title: "Restore review", confirm: "Restore review", desc: `The ${what} will be visible again and count toward the product rating.` },
      delete: { title: "Delete review", confirm: "Delete permanently", desc: `The ${what} will be permanently deleted. This can't be undone.` },
    }[action];
    openReasonDialog({
      key: `review:${getId(row)}`,
      title: copy.title,
      description: copy.desc,
      confirmLabel: copy.confirm,
      destructive: action !== "publish",
      reasonLabel: "Moderation reason (required)",
      reasonPlaceholder:
        action === "publish" ? "e.g. Re-checked: the review is about the product, not spam." : "e.g. Contains abusive language toward the seller.",
      reasonRule: shortReasonError,
      run: async ({ reason }) => {
        const id = encodeURIComponent(getId(row));
        if (action === "delete") {
          await apiRequest(`/reviews/${id}`, { method: "DELETE", body: JSON.stringify({ reason }) });
        } else {
          await apiRequest(`/admin/reviews/${id}/hide`, {
            method: "POST",
            body: JSON.stringify({ status: action === "hide" ? "hidden" : "published", reason }),
          });
        }
        toast.success(copy.title === "Delete review" ? "Review deleted" : action === "hide" ? "Review hidden" : "Review restored");
        await Promise.all([loadReviews(), loadOverview()]);
      },
    });
  };

  /* ------------------------------------------------------------ derived */

  const ov = overview ?? {};
  const ovOrders = (ov.orders as RecordItem | undefined) ?? {};
  const ovUsers = (ov.users as RecordItem | undefined) ?? {};
  const ovProducts = (ov.products as RecordItem | undefined) ?? {};
  const ovPayments = (ov.payments as RecordItem | undefined) ?? {};
  const ovQueues = (ov.pendingQueues as RecordItem | undefined) ?? {};
  const byRole = (ovUsers.byRole as Record<string, number> | undefined) ?? {};
  const ordersByStatus = (ovOrders.byStatus as Record<string, number> | undefined) ?? {};

  const gmv = Number(ovOrders.gmv ?? 0);
  const platformCommission = Number(ovOrders.platformCommission ?? ovPayments.commissionTotal ?? 0);
  const totalUsers = Number(ovUsers.total ?? 0);
  const totalProducts = Number(
    ovProducts.total ?? (productCounts ? Object.values(productCounts).reduce((sum, n) => sum + n, 0) : 0)
  );
  const pendingProducts = Number(
    productCounts?.pending_review ?? (ovProducts.byStatus as RecordItem | undefined)?.pending_review ?? 0
  );
  const totalOrders = Number(ovOrders.total ?? 0);
  const paidOrders = Number(ordersByStatus.paid ?? 0) + Number(ordersByStatus.partially_refunded ?? 0);
  const pendingAppCount = Number(ovQueues.sellerApplications ?? pendingApps ?? 0);
  const hiddenReviews = Number(ovQueues.hiddenReviews ?? 0);
  const paymentsNeedingReview = Number(ovPayments.needsReview ?? 0);

  /** Monthly series: the backend's `monthly`, else built from the admin order list. */
  const monthly = React.useMemo(() => {
    if (Array.isArray(ov.monthly)) {
      return (ov.monthly as RecordItem[]).map((m) => ({
        label: monthLabel(String(m.month ?? "")).split(" ")[0],
        fullLabel: monthLabel(String(m.month ?? "")),
        newUsers: Number(m.newUsers ?? 0),
        gmv: Number(m.gmv ?? 0),
        commission: Number(m.commission ?? m.platformCommission ?? 0),
        orders: Number(m.orders ?? 0),
      }));
    }
    if (ordersUnavailable || orders.length === 0) return null;
    const months = emptyMonths(12).map((m) => ({ key: m.month, label: m.label.split(" ")[0], fullLabel: m.label, newUsers: 0, gmv: 0, commission: 0, orders: 0 }));
    const byKey = new Map(months.map((m) => [m.key, m]));
    for (const o of orders) {
      if (!["paid", "fulfilled", "partially_refunded"].includes(lowerStatus(o.status))) continue;
      const d = new Date(String(o.paidAt ?? o.createdAt ?? ""));
      if (Number.isNaN(d.getTime())) continue;
      const m = byKey.get(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
      if (!m) continue;
      const net = Number(o.total ?? 0) - Number(o.refundedAmount ?? 0);
      m.gmv += net;
      m.commission += Number(o.platformFee ?? net * (FIXED_COMMISSION_PERCENT / 100));
      m.orders += 1;
    }
    return months;
  }, [ov.monthly, orders, ordersUnavailable]);
  const monthlyLoading = overviewLoading || (!Array.isArray(ov.monthly) && ordersLoading);
  const monthlyRows = monthly ?? [];
  const categoryRows = Array.isArray(ov.categoryDistribution) ? (ov.categoryDistribution as RecordItem[]) : [];
  const recentOrders = orders.slice(0, 6);
  const productPerformance = Array.isArray(ov.productPerformance) ? (ov.productPerformance as RecordItem[]) : [];
  const reviewSummary = (ov.reviews as RecordItem | undefined) ?? {};

  const topSellers = Array.isArray(ov.topSellers) ? (ov.topSellers as RecordItem[]) : [];

  const ovCommission = (ov.commission as RecordItem | undefined) ?? {};
  const commissionPercent = Number(
    commission?.percent ?? ovCommission.percent ?? (commission?.rate != null ? Number(commission.rate) * 100 : FIXED_COMMISSION_PERCENT)
  );


  /* ------------------------------------------------------------ columns */

  const userColumns: ColumnDef<RecordItem>[] = [
    {
      key: "name",
      header: "User",
      render: (row) => (
        <div>
          <p className="font-medium">
            {String(row.name ?? "Unnamed")}
            {isSelf(row) && <span className="ml-1.5 text-[11px] font-normal text-muted-foreground">(you)</span>}
          </p>
          <p className="text-xs text-muted-foreground">{String(row.email ?? "")}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (row) =>
        isSelf(row) ? (
          <StatusBadge status={lowerStatus(row.role) || "buyer"} />
        ) : (
          <select
            aria-label={`Role for ${String(row.email ?? row.name ?? "user")}`}
            className={cn(selectClass, "h-8 text-xs")}
            value={lowerStatus(row.role) || "buyer"}
            onChange={(e) => confirmRoleChange(row, e.target.value)}
          >
            {USER_ROLES.map((r) => (
              <option key={r} value={r}>
                {label(r)}
              </option>
            ))}
          </select>
        ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={lowerStatus(row.status) || "active"} />,
    },
    {
      key: "joined",
      header: "Joined",
      render: (row) => <span className="text-xs text-muted-foreground">{formatDate(row.createdAt)}</span>,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (row) => {
        if (isSelf(row)) return <span className="text-xs text-muted-foreground">Your account</span>;
        const suspended = lowerStatus(row.status) === "suspended";
        return (
          <Button size="sm" variant={suspended ? "outline" : "destructive"} onClick={() => confirmStatusChange(row)}>
            {suspended ? <RotateCcw className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
            {suspended ? "Reactivate" : "Suspend"}
          </Button>
        );
      },
    },
  ];

  const appColumns: ColumnDef<RecordItem>[] = [
    {
      key: "store",
      header: "Store / Applicant",
      render: (row) => {
        const u = (row.applicant ?? row.user) as RecordItem | undefined;
        return (
          <div className="max-w-[240px]">
            <p className="font-medium">{String(row.shopName ?? row.storeName ?? "Creator Store")}</p>
            <p className="truncate text-xs text-muted-foreground">
              {u ? `${String(u.name ?? "")} · ${String(u.email ?? "")}` : `Applicant ${String(row.applicantId ?? "").slice(-6)}`}
            </p>
          </div>
        );
      },
    },
    {
      key: "about",
      header: "About",
      render: (row) => {
        const links = Array.isArray(row.portfolioUrls) ? (row.portfolioUrls as unknown[]).map(String) : [];
        return (
          <div className="max-w-xs space-y-1">
            <p className="text-xs font-medium">{String(row.category ?? "—")}</p>
            <p className="line-clamp-2 text-xs text-muted-foreground" title={String(row.bio ?? "")}>
              {String(row.bio ?? "")}
            </p>
            {links.length > 0 && (
              <p className="flex flex-wrap gap-x-2 text-[11px]">
                {links.slice(0, 3).map((l) => (
                  <a key={l} href={l} target="_blank" rel="noopener noreferrer nofollow" className="text-primary hover:underline">
                    {(() => {
                      try {
                        return new URL(l).hostname;
                      } catch {
                        return "link";
                      }
                    })()}
                  </a>
                ))}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <div className="max-w-[200px] space-y-1">
          <StatusBadge status={lowerStatus(row.status) || "pending"} />
          {Boolean(row.adminNote) && (
            <p className="line-clamp-2 text-[11px] text-muted-foreground" title={String(row.adminNote)}>
              {String(row.adminNote)}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "date",
      header: "Applied",
      render: (row) => <span className="text-xs text-muted-foreground">{formatDate(row.createdAt)}</span>,
    },
    {
      key: "actions",
      header: "Decision",
      className: "text-right",
      render: (row) =>
        lowerStatus(row.status) === "pending" ? (
          <div className="flex justify-end gap-1.5">
            <Button size="sm" variant="outline" onClick={() => confirmApplication(row, "approve")}>
              <Check className="h-3.5 w-3.5 text-mint" />
              Approve
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={() => confirmApplication(row, "reject")}
            >
              <X className="h-3.5 w-3.5" />
              Reject
            </Button>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">
            {row.reviewedAt ? `Decided ${formatDate(row.reviewedAt)}` : "—"}
          </span>
        ),
    },
  ];

  const productColumns: ColumnDef<RecordItem>[] = [
    {
      key: "title",
      header: "Product",
      render: (row) => {
        const seller = row.seller as RecordItem | undefined;
        const files = row.fileSummary as RecordItem | undefined;
        const fileCount = Number(files?.count ?? (Array.isArray(row.files) ? row.files.length : 0));
        return (
          <div className="max-w-[260px]">
            <p className="truncate font-medium">{String(row.title ?? "Untitled")}</p>
            <p className="truncate text-xs text-muted-foreground">
              {String(seller?.name || seller?.email || row.creator || "Seller")}
              {" · "}
              {fileCount === 0 ? (
                <span className="text-destructive">no files</span>
              ) : (
                `${fileCount} file${fileCount === 1 ? "" : "s"}`
              )}
            </p>
          </div>
        );
      },
    },
    {
      key: "price",
      header: "Price",
      render: (row) => <span className="font-semibold">{formatMoney(row.price)}</span>,
    },
    {
      key: "status",
      header: "Approval",
      render: (row) => {
        const status = normalizeProductStatus(row.status ?? row.approvalStatus);
        const reason = moderationReason(row);
        return (
          <div className="max-w-[240px] space-y-1">
            <StatusBadge status={status === "unknown" ? String(row.status ?? "PENDING") : status} />
            {reason && (status === "rejected" || status === "archived") && (
              <p className="line-clamp-2 text-[11px] text-muted-foreground" title={reason}>
                {reason}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: "updated",
      header: "Updated",
      render: (row) => (
        <span className="text-xs text-muted-foreground">{formatDate(row.updatedAt ?? row.createdAt)}</span>
      ),
    },
    {
      key: "actions",
      header: "Moderation",
      className: "text-right",
      render: (row) => {
        const id = getId(row);
        const status = normalizeProductStatus(row.status ?? row.approvalStatus);
        const busy = actionBusyId === id;
        return (
          <div className="flex justify-end gap-1.5">
            {status === "pending_review" && (
              <Button size="sm" variant="outline" disabled={busy} onClick={() => handleApproveProduct(row)}>
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5 text-mint" />}
                Approve
              </Button>
            )}
            {(status === "pending_review" || status === "approved") && (
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive hover:text-destructive"
                disabled={busy}
                onClick={() => openRejectDialog(row)}
              >
                <X className="h-3.5 w-3.5" />
                Reject
              </Button>
            )}
            {status !== "archived" && (
              <Button
                size="icon"
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  setArchiveTarget(row);
                  setArchiveReason("");
                  setDialogError(null);
                }}
                aria-label={`Archive ${titleOf(row)}`}
                title="Archive"
              >
                <Archive className="h-3.5 w-3.5" />
              </Button>
            )}
            <Button
              size="icon"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              disabled={busy}
              onClick={() => {
                setDeleteTarget(row);
                setDialogError(null);
              }}
              aria-label={`Delete ${titleOf(row)}`}
              title="Delete permanently"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        );
      },
    },
  ];

  const productFilterBar = (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter products by status">
      {PRODUCT_FILTERS.map((filter) => {
        const count =
          filter === "all"
            ? productCounts
              ? PRODUCT_STATUSES.reduce((sum, key) => sum + (productCounts[key] ?? 0), 0)
              : undefined
            : productCounts?.[filter];
        const active = productFilter === filter;
        return (
          <button
            key={filter}
            type="button"
            aria-pressed={active}
            onClick={() => setProductFilter(filter)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-muted-foreground hover:bg-muted"
            )}
          >
            {filter === "all" ? "All" : PRODUCT_STATUS_LABELS[filter]}
            {count !== undefined && <span className="ml-1 opacity-80">{count}</span>}
          </button>
        );
      })}
    </div>
  );

  const txOf = (row: RecordItem) => (row.transaction ?? row.payment) as RecordItem | null | undefined;

  const orderColumns: ColumnDef<RecordItem>[] = [
    {
      key: "id",
      header: "Order",
      render: (row) => <span className="font-mono text-xs">#{orderNo(row)}</span>,
    },
    {
      key: "buyer",
      header: "Buyer",
      render: (row) => {
        const b = row.buyer as RecordItem | undefined;
        return (
          <div className="text-xs">
            <p className="font-medium">{String(b?.name ?? "Buyer")}</p>
            <p className="text-muted-foreground">{String(b?.email ?? "")}</p>
          </div>
        );
      },
    },
    {
      key: "items",
      header: "Items",
      render: (row) => {
        const items = Array.isArray(row.items) ? (row.items as RecordItem[]) : [];
        return (
          <span className="text-xs">
            {String(items[0]?.title ?? "—")}
            {items.length > 1 && <span className="text-muted-foreground"> +{items.length - 1} more</span>}
          </span>
        );
      },
    },
    {
      key: "amount",
      header: "Total",
      render: (row) => (
        <div>
          <span className="font-semibold">{formatMoney(row.total)}</span>
          {Number(row.refundedAmount ?? 0) > 0 && (
            <p className="text-[11px] text-destructive">−{formatMoney(row.refundedAmount)} refunded</p>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <div className="space-y-1">
          <StatusBadge status={lowerStatus(row.status) || "pending"} />
          {txOf(row)?.status ? (
            <p className="text-[11px] text-muted-foreground">Payment: {label(lowerStatus(txOf(row)?.status))}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: "date",
      header: "Date",
      render: (row) => <span className="text-xs text-muted-foreground">{formatDate(row.createdAt)}</span>,
    },
    {
      key: "view",
      header: "",
      className: "text-right",
      render: (row) => (
        <Button size="sm" variant="ghost" onClick={() => void openOrder(row)}>
          <Eye className="h-3.5 w-3.5" />
          View
        </Button>
      ),
    },
  ];

  const verificationOf = (p: RecordItem) => lowerStatus(p.verification ?? p.verificationStatus);

  const paymentColumns: ColumnDef<RecordItem>[] = [
    {
      key: "id",
      header: "Payment",
      render: (row) => (
        <div className="text-xs">
          <p className="font-mono">#{orderNo(row)}</p>
          <p className="text-muted-foreground">
            {String(row.provider ?? "stripe")} {refOf(row)}
          </p>
        </div>
      ),
    },
    {
      key: "buyer",
      header: "Buyer",
      render: (row) => {
        const b = row.buyer as RecordItem | undefined;
        return <span className="text-xs">{String(b?.email ?? b?.name ?? "—")}</span>;
      },
    },
    {
      key: "amount",
      header: "Amount",
      render: (row) => {
        const refunded = Number(row.refundedAmount ?? (row.refund as RecordItem | undefined)?.amount ?? 0);
        const commissionAmount = Number(
          typeof row.commission === "object" && row.commission
            ? (row.commission as RecordItem).platformFee ?? (row.commission as RecordItem).amount ?? 0
            : row.commission ?? 0
        );
        return (
          <div className="text-xs">
            <p className="text-sm font-semibold">{formatMoney(row.amount)}</p>
            {commissionAmount > 0 && ["succeeded", "partially_refunded", "refunded"].includes(lowerStatus(row.status)) && <p className="text-muted-foreground">Fee {formatMoney(commissionAmount)}</p>}
            {refunded > 0 && <p className="text-destructive">−{formatMoney(refunded)} refunded</p>}
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <div className="space-y-1">
          <StatusBadge status={lowerStatus(row.status)} />
          {verificationOf(row) && (
            <p
              className={cn(
                "text-[11px]",
                verificationOf(row) === "verified" ? "text-mint" : verificationOf(row) === "pending" ? "text-muted-foreground" : "text-destructive"
              )}
            >
              {verificationOf(row) === "verified" ? "Verified by Stripe" : label(verificationOf(row))}
            </p>
          )}
          {Boolean(row.needsReview) && <p className="text-[11px] font-medium text-destructive">Needs review</p>}
        </div>
      ),
    },
    {
      key: "date",
      header: "Date",
      render: (row) => <span className="text-xs text-muted-foreground">{formatDate(row.createdAt)}</span>,
    },
    {
      key: "view",
      header: "",
      className: "text-right",
      render: (row) => (
        <Button size="sm" variant="ghost" onClick={() => setPaymentDetail(row)}>
          <Eye className="h-3.5 w-3.5" />
          View
        </Button>
      ),
    },
  ];

  const reviewColumns: ColumnDef<RecordItem>[] = [
    {
      key: "product",
      header: "Product",
      render: (row) => {
        const prod = row.product as RecordItem | undefined;
        const buyer = row.buyer as RecordItem | undefined;
        return (
          <div className="max-w-[200px] text-xs">
            {prod?.slug ? (
              <Link href={`/product/${String(prod.slug)}`} className="text-sm font-medium hover:text-primary">
                {String(prod.title ?? "Product")}
              </Link>
            ) : (
              <p className="text-sm font-medium">{String(prod?.title ?? "Product")}</p>
            )}
            <p className="text-muted-foreground">by {String(buyer?.name ?? "buyer")}</p>
          </div>
        );
      },
    },
    {
      key: "comment",
      header: "Review",
      render: (row) => (
        <div className="max-w-xs space-y-1 text-xs">
          <p className="font-semibold text-amber-500">{"★".repeat(Math.max(0, Math.min(5, Number(row.rating ?? 0))))}</p>
          {Boolean(row.title) && <p className="font-medium">{String(row.title)}</p>}
          <p className="line-clamp-3 text-muted-foreground">{String(row.comment ?? "—")}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => {
        const mod = row.moderation as RecordItem | null | undefined;
        return (
          <div className="max-w-[200px] space-y-1">
            <StatusBadge status={lowerStatus(row.status) || "published"} />
            {mod?.reason ? (
              <p className="line-clamp-2 text-[11px] text-muted-foreground" title={String(mod.reason)}>
                {mod.action ? `${label(String(mod.action))}: ` : ""}
                {String(mod.reason)}
              </p>
            ) : null}
          </div>
        );
      },
    },
    {
      key: "date",
      header: "Posted",
      render: (row) => <span className="text-xs text-muted-foreground">{formatDate(row.createdAt)}</span>,
    },
    {
      key: "actions",
      header: "Moderate",
      className: "text-right",
      render: (row) => {
        const hidden = lowerStatus(row.status) === "hidden";
        return (
          <div className="flex justify-end gap-1.5">
            <Button size="sm" variant="outline" onClick={() => confirmReview(row, hidden ? "publish" : "hide")}>
              {hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {hidden ? "Restore" : "Hide"}
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={() => confirmReview(row, "delete")}
              aria-label="Delete review"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        );
      },
    },
  ];

  const unavailable = (what: string) => (
    <Card>
      <CardContent className="flex items-center gap-3 p-6 text-sm text-muted-foreground">
        <AlertNote />
        {what} isn&apos;t available on this server yet. Nothing is shown rather than placeholder data.
      </CardContent>
    </Card>
  );

  /* ------------------------------------------------------------ render */

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Admin workspace</p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
            {ADMIN_TITLES[activeTab] ?? "Admin Dashboard"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {activeTab === "overview"
              ? `Welcome back, ${adminName}. Live platform figures from verified orders and payments.`
              : "Platform-wide moderation, approvals, payments and commission controls."}
          </p>
        </div>
      </div>

      {activeTab === "overview" && (
        <div className="space-y-6">
          {overviewError && (
            <Card>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
                <span className="flex items-center gap-2 text-destructive">
                  <AlertNote />
                  {overviewError}
                </span>
                <Button size="sm" variant="outline" onClick={() => void loadOverview()}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retry
                </Button>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Total Users" value={totalUsers.toLocaleString("en-US")} subtitle={`${Number(byRole.admin ?? 0)} admin account${Number(byRole.admin ?? 0) === 1 ? "" : "s"}`} icon={Users} loading={overviewLoading} />
            <StatCard title="Total Buyers" value={Number(byRole.buyer ?? 0).toLocaleString("en-US")} subtitle="Accounts that can purchase" icon={UserRound} tone="sky" loading={overviewLoading} />
            <StatCard title="Total Sellers" value={Number(byRole.seller ?? 0).toLocaleString("en-US")} subtitle={`${pendingAppCount} applications pending`} icon={Store} tone="mint" loading={overviewLoading} />
            <StatCard title="Total Products" value={totalProducts.toLocaleString("en-US")} subtitle={`${Number((ovProducts.byStatus as RecordItem | undefined)?.approved ?? 0)} approved`} icon={Package} tone="navy" loading={overviewLoading} />
            <StatCard title="Pending Approvals" value={pendingProducts.toLocaleString("en-US")} subtitle="Products awaiting review" icon={Clock3} tone="amber" loading={overviewLoading} />
            <StatCard title="Total Orders" value={totalOrders.toLocaleString("en-US")} subtitle={`${paidOrders} paid · ${Number(ordersByStatus.refunded ?? 0)} refunded`} icon={Receipt} loading={overviewLoading} trend={lastMonthTrend(monthlyRows.map((m) => m.orders))} trendLabel="last month vs prior" />
            <StatCard title="Verified Gross Revenue" value={formatMoney(gmv)} subtitle="Stripe-verified sales, net of refunds" icon={CreditCard} tone="mint" loading={overviewLoading} trend={lastMonthTrend(monthlyRows.map((m) => m.gmv))} trendLabel="last month vs prior" />
            <StatCard title="Platform Commission" value={formatMoney(platformCommission)} subtitle={`${commissionPercent}% of verified sales`} icon={Percent} tone="violet" loading={overviewLoading} />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <TrendChart
              className="xl:col-span-2"
              title="Monthly Revenue"
              description="Verified gross sales and platform commission, last 12 months"
              data={monthlyRows}
              series={[
                { key: "gmv", label: "Gross revenue" },
                { key: "commission", label: "Commission" },
              ]}
              kind="area"
              loading={monthlyLoading}
              error={overviewError && !monthly ? overviewError : null}
              emptyText="No verified sales in the last 12 months."
            />
            <DonutChart
              title="User Overview"
              description="Accounts by role"
              totalLabel="Users"
              items={[
                { key: "buyer", label: "Buyers", value: Number(byRole.buyer ?? 0), colorClass: CATEGORY_CLASS[0], href: "/dashboard/admin/buyers" },
                { key: "seller", label: "Sellers", value: Number(byRole.seller ?? 0), colorClass: CATEGORY_CLASS[1], href: "/dashboard/admin/seller-accounts" },
                { key: "admin", label: "Admins", value: Number(byRole.admin ?? 0), colorClass: CATEGORY_CLASS[2] },
              ]}
              loading={overviewLoading}
              error={overviewError}
              emptyText="No users yet."
            />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <TrendChart
              className="xl:col-span-2"
              title="Orders & Registrations"
              description="Verified orders and new user sign-ups per month"
              data={monthlyRows}
              series={[
                { key: "orders", label: "Orders" },
                { key: "newUsers", label: "New users" },
              ]}
              kind="bar"
              valueType="number"
              loading={monthlyLoading}
              emptyText="No orders or registrations in the last 12 months."
            />
            <DonutChart
              title="Product Overview"
              description="Catalogue by moderation status"
              totalLabel="Products"
              items={[
                { key: "approved", label: "Approved", value: Number((ovProducts.byStatus as Record<string, number> | undefined)?.approved ?? 0), colorClass: STATUS_CLASS.good, href: "/dashboard/admin/products" },
                { key: "pending", label: "Pending review", value: Number((ovProducts.byStatus as Record<string, number> | undefined)?.pending_review ?? 0), colorClass: STATUS_CLASS.warning, href: "/dashboard/admin/approvals" },
                { key: "rejected", label: "Rejected", value: Number((ovProducts.byStatus as Record<string, number> | undefined)?.rejected ?? 0), colorClass: STATUS_CLASS.critical },
                { key: "other", label: "Draft & archived", value: Number((ovProducts.byStatus as Record<string, number> | undefined)?.draft ?? 0) + Number((ovProducts.byStatus as Record<string, number> | undefined)?.archived ?? 0), colorClass: STATUS_CLASS.neutral },
              ]}
              loading={overviewLoading}
              error={overviewError}
              emptyText="No products yet."
            />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="min-w-0 xl:col-span-2">
              <DataTable
                title="Recent Orders"
                description="Latest marketplace orders"
                columns={orderColumns.filter((c) => ["id", "buyer", "amount", "date", "status"].includes(c.key))}
                data={recentOrders}
                rowKey={(row, idx) => getId(row) || String(idx)}
                loading={ordersLoading}
                error={ordersError}
                onRetry={loadOrders}
                emptyTitle="No orders yet"
                actions={
                  <Button size="sm" variant="ghost" onClick={() => setActiveTab("orders")}>
                    View all
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                }
              />
            </div>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Store className="h-4 w-4 text-primary" />
                  Recent Seller Registrations
                </CardTitle>
                <CardDescription>Newest seller accounts</CardDescription>
              </CardHeader>
              <CardContent>
                {recentSellersLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-11 animate-pulse rounded-xl bg-muted" />
                    ))}
                  </div>
                ) : recentSellersError ? (
                  <div className="space-y-2 text-sm text-destructive">
                    <p>{recentSellersError}</p>
                    <Button size="sm" variant="outline" onClick={() => void loadRecentSellers()}>
                      Retry
                    </Button>
                  </div>
                ) : recentSellers.length === 0 ? (
                  <p className="py-4 text-sm text-muted-foreground">No seller accounts yet.</p>
                ) : (
                  <ul className="space-y-3">
                    {recentSellers.map((u) => {
                      const profile = (u.sellerProfile as RecordItem | null | undefined) ?? null;
                      const nm = String(profile?.shopName ?? u.name ?? "Seller");
                      return (
                        <li key={getId(u)} className="flex items-center gap-3">
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                            {nm.slice(0, 2).toUpperCase()}
                          </span>
                          <div className="min-w-0 flex-1">
                            <Link href={`/sellers/${getId(u)}`} className="block truncate text-sm font-medium hover:text-primary">
                              {nm}
                            </Link>
                            <p className="truncate text-xs text-muted-foreground">{String(u.email ?? "")}</p>
                          </div>
                          <span className="shrink-0 text-[11px] text-muted-foreground">{formatDate(u.createdAt)}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <Button size="sm" variant="outline" className="mt-4 w-full" onClick={() => setActiveTab("seller-accounts")}>
                  View all sellers
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
            <BarList
              title="Top Selling Products"
              description="By verified units sold"
              items={productPerformance.map((p, idx) => ({
                key: String(p.productId ?? idx),
                label: String(p.title ?? "Product"),
                value: Number(p.unitsSold ?? 0),
                meta: `${formatMoney(p.revenue ?? 0)} revenue · ${Number(p.orders ?? 0)} orders`,
                href: p.slug ? `/product/${String(p.slug)}` : undefined,
                thumbnailUrl: String(p.thumbnailUrl ?? ""),
              }))}
              loading={overviewLoading}
              limit={5}
              emptyText="No verified sales yet."
            />
            <BarList
              title="Category Distribution"
              description="Approved products per category"
              items={categoryRows.map((c) => ({
                key: String(c.category),
                label: String(c.name ?? c.category),
                value: Number(c.approvedProducts ?? 0),
                meta: `${Number(c.unitsSold ?? 0)} sold · ${formatMoney(c.revenue ?? 0)} revenue`,
                href: `/categories/${String(c.category)}`,
              }))}
              loading={overviewLoading}
              limit={6}
              emptyText="No categories yet."
            />
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  System Overview
                </CardTitle>
                <CardDescription>Verified totals and queues awaiting action</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <dl className="mb-3 grid grid-cols-2 gap-2">
                  {(
                    [
                      ["Verified revenue", formatMoney(gmv)],
                      ["Commission", formatMoney(platformCommission)],
                      ["Refunded", formatMoney(ovOrders.refundedSales ?? 0)],
                      ["Paid orders", String(paidOrders)],
                      ["Pending orders", String(Number(ordersByStatus.pending ?? 0))],
                      ["Succeeded payments", String(Number((ovPayments.byStatus as RecordItem | undefined)?.succeeded ?? 0))],
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k} className="rounded-xl border border-border/70 px-3 py-2">
                      <dt className="text-[11px] text-muted-foreground">{k}</dt>
                      <dd className="font-display text-sm font-semibold tabular-nums">{overviewLoading ? "…" : v}</dd>
                    </div>
                  ))}
                </dl>
                {(
                  [
                    ["Seller Applications", pendingAppCount, "sellers"],
                    ["Product Submissions", pendingProducts, "approvals"],
                    ["Payments Needing Review", paymentsNeedingReview, "payments"],
                    ["Hidden Reviews", hiddenReviews, "reviews"],
                  ] as const
                ).map(([text, count, tab]) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      if (tab === "payments") setPaymentNeedsReview(true);
                      if (tab === "reviews") setReviewStatus("hidden");
                      if (tab === "sellers") setAppStatus("pending");
                      setActiveTab(tab);
                    }}
                    className="group flex w-full items-center justify-between rounded-xl border border-transparent bg-muted/50 px-4 py-3 text-left transition-colors hover:border-primary/20 hover:bg-primary/5"
                  >
                    <span>{text}</span>
                    <span className="flex items-center gap-2">
                      <span
                        className={`min-w-7 rounded-full px-2 py-0.5 text-center text-xs font-bold ${
                          !overviewLoading && Number(count) > 0 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {overviewLoading ? "…" : count}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </button>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {activeTab === "analytics" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Verified Gross Revenue" value={formatMoney(gmv)} subtitle="Net of refunds" icon={CreditCard} tone="mint" loading={overviewLoading} trend={lastMonthTrend(monthlyRows.map((m) => m.gmv))} trendLabel="last month vs prior" />
            <StatCard title="Platform Commission" value={formatMoney(platformCommission)} subtitle={`${commissionPercent}% of verified sales`} icon={Percent} loading={overviewLoading} trend={lastMonthTrend(monthlyRows.map((m) => m.commission))} trendLabel="last month vs prior" />
            <StatCard title="Published Reviews" value={Number(reviewSummary.published ?? 0)} subtitle={`${Number(reviewSummary.hidden ?? 0)} hidden by moderators`} icon={MessageSquareWarning} tone="navy" loading={overviewLoading} />
            <StatCard title="Average Rating" value={Number(reviewSummary.avgRating ?? 0) ? Number(reviewSummary.avgRating).toFixed(2) : "—"} subtitle="Across published reviews" icon={CheckSquare} tone="amber" loading={overviewLoading} />
          </div>
          <TrendChart
            title="Monthly Revenue"
            description="Verified gross sales and platform commission, last 12 months"
            data={monthlyRows}
            series={[
              { key: "gmv", label: "Gross revenue" },
              { key: "commission", label: "Commission" },
            ]}
            loading={monthlyLoading}
            emptyText="No verified sales in the last 12 months."
          />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <BarList
              title="Revenue by Category"
              description="Verified sales net of refunds"
              items={categoryRows
                .map((c) => ({
                  key: String(c.category),
                  label: String(c.name ?? c.category),
                  value: Number(c.revenue ?? 0),
                  meta: `${Number(c.unitsSold ?? 0)} units · ${Number(c.approvedProducts ?? 0)} approved products`,
                }))
                .sort((a, b) => b.value - a.value)}
              valueType="currency"
              loading={overviewLoading}
              limit={8}
              emptyText="No category sales yet."
            />
            <BarList
              title="Top Sellers"
              description="By verified gross sales"
              items={topSellers.map((s, idx) => ({
                key: String(s.sellerId ?? s.id ?? idx),
                label: String(s.shopName ?? s.name ?? "Seller"),
                value: Number(s.gross ?? s.gmv ?? s.revenue ?? 0),
                meta: `${Number(s.unitsSold ?? 0)} units sold`,
                href: s.sellerId ? `/sellers/${String(s.sellerId)}` : undefined,
              }))}
              valueType="currency"
              loading={overviewLoading}
              limit={8}
              emptyText="No verified sales yet."
            />
          </div>
          <BarList
            title="Product Performance"
            description="Top products by verified revenue"
            items={productPerformance.map((p, idx) => ({
              key: String(p.productId ?? idx),
              label: String(p.title ?? "Product"),
              value: Number(p.revenue ?? 0),
              meta: `${Number(p.unitsSold ?? 0)} units · ${formatMoney(p.commission ?? 0)} commission · ★ ${Number((p.rating as RecordItem | undefined)?.avg ?? 0).toFixed(1)}`,
              href: p.slug ? `/product/${String(p.slug)}` : undefined,
              thumbnailUrl: String(p.thumbnailUrl ?? ""),
            }))}
            valueType="currency"
            loading={overviewLoading}
            limit={10}
            emptyText="No verified sales yet."
          />
          <DataTable
            title="Monthly Report"
            description="Orders, verified revenue and registrations per month"
            columns={[
              { key: "month", header: "Month", render: (m) => <span className="font-medium">{String(m.fullLabel)}</span> },
              { key: "orders", header: "Orders", render: (m) => Number(m.orders) },
              { key: "gmv", header: "Gross revenue", render: (m) => formatMoney(m.gmv) },
              { key: "commission", header: "Commission", render: (m) => formatMoney(m.commission) },
              { key: "newUsers", header: "New users", render: (m) => Number(m.newUsers) },
            ]}
            data={[...monthlyRows].reverse() as unknown as RecordItem[]}
            rowKey={(m) => String(m.fullLabel)}
            loading={monthlyLoading}
            error={overviewError}
            onRetry={loadOverview}
            emptyTitle="No monthly data yet"
            pageSize={12}
          />
        </div>
      )}

      {activeTab === "notifications" && <NotificationsPanel role="ADMIN" />}
      {activeTab === "profile" && <AccountSettings mode="profile" />}
      {activeTab === "settings" && <AccountSettings mode="settings" />}

      {view === "users" && (
        <DataTable
          title={activeTab === "buyers" ? "Buyer Accounts" : activeTab === "seller-accounts" ? "Seller Accounts" : "Users & Roles"}
          description="Search accounts, change roles, and suspend or reactivate access."
          columns={userColumns}
          data={users}
          rowKey={(row, idx) => getId(row) || String(idx)}
          loading={usersLoading}
          error={usersError}
          onRetry={loadUsers}
          emptyTitle="No users match these filters"
          actions={
            <form
              className="flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setUserSearch(userQuery.trim());
              }}
            >
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  aria-label="Search users"
                  placeholder="Name or email"
                  className="h-9 w-44 pl-8"
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                />
              </div>
              <select aria-label="Filter by role" className={selectClass} value={userRole} onChange={(e) => setUserRole(e.target.value)}>
                <option value="all">All roles</option>
                {USER_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {label(r)}
                  </option>
                ))}
              </select>
              <select aria-label="Filter by status" className={selectClass} value={userStatus} onChange={(e) => setUserStatus(e.target.value)}>
                <option value="all">All statuses</option>
                {USER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {label(s)}
                  </option>
                ))}
              </select>
              <Button type="submit" size="sm" variant="outline">
                Search
              </Button>
            </form>
          }
        />
      )}

      {activeTab === "sellers" && (
        <DataTable
          title="Seller Applications"
          description="Approve or reject creator store applications. Rejections need a reason."
          columns={appColumns}
          data={applications}
          rowKey={(row, idx) => getId(row) || String(idx)}
          loading={appsLoading}
          error={appsError}
          onRetry={loadApplications}
          emptyTitle={appStatus === "pending" ? "No applications waiting" : "No seller applications"}
          actions={
            <select aria-label="Filter applications" className={selectClass} value={appStatus} onChange={(e) => setAppStatus(e.target.value)}>
              {APPLICATION_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {label(s)}
                </option>
              ))}
              <option value="all">All</option>
            </select>
          }
        />
      )}

      {view === "products" && (
        <DataTable
          title={activeTab === "approvals" ? "Product Approvals" : "Products"}
          description={activeTab === "approvals" ? "Review submitted digital products before they go live." : "Every product on the marketplace, filterable by status."}
          columns={productColumns}
          data={products}
          rowKey={(row, idx) => getId(row) || String(idx)}
          loading={productsLoading}
          error={productsError}
          onRetry={loadProducts}
          actions={productFilterBar}
          emptyTitle={
            productFilter === "all"
              ? "No products yet"
              : `No ${PRODUCT_STATUS_LABELS[productFilter].toLowerCase()} products`
          }
          emptyDescription={
            productFilter === "pending_review"
              ? "New seller submissions will appear here for review."
              : "Products with this status will appear here."
          }
        />
      )}

      {activeTab === "orders" &&
        (ordersUnavailable ? (
          unavailable("Order management")
        ) : (
          <DataTable
            title="Platform Orders"
            description="Orders are marked paid only by verified Stripe payments, never by hand."
            columns={orderColumns}
            data={orders}
            rowKey={(row, idx) => getId(row) || String(idx)}
            loading={ordersLoading}
            error={ordersError}
            onRetry={loadOrders}
            emptyTitle="No orders found"
            actions={
              <form
                className="flex flex-wrap items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  setOrderSearch(orderQuery.trim());
                }}
              >
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    aria-label="Search orders"
                    placeholder="Order # or buyer"
                    className="h-9 w-44 pl-8"
                    value={orderQuery}
                    onChange={(e) => setOrderQuery(e.target.value)}
                  />
                </div>
                <select aria-label="Filter by order status" className={selectClass} value={orderStatus} onChange={(e) => setOrderStatus(e.target.value)}>
                  <option value="all">All statuses</option>
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {label(s)}
                    </option>
                  ))}
                </select>
                <Input aria-label="From date" type="date" className="h-9 w-36" value={orderFrom} onChange={(e) => setOrderFrom(e.target.value)} />
                <Input aria-label="To date" type="date" className="h-9 w-36" value={orderTo} onChange={(e) => setOrderTo(e.target.value)} />
                <Button type="submit" size="sm" variant="outline">
                  Search
                </Button>
              </form>
            }
          />
        ))}

      {activeTab === "payments" &&
        (paymentsUnavailable ? (
          unavailable("Payment management")
        ) : (
          <DataTable
            title="Payments"
            description="Stripe payments with verification status. Card details are never stored or shown."
            columns={paymentColumns}
            data={payments}
            rowKey={(row, idx) => getId(row) || String(idx)}
            loading={paymentsLoading}
            error={paymentsError}
            onRetry={loadPayments}
            emptyTitle="No payment records match"
            actions={
              <form
                className="flex flex-wrap items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  setPaymentSearch(paymentQuery.trim());
                }}
              >
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    aria-label="Search payments"
                    placeholder="Order # or buyer"
                    className="h-9 w-44 pl-8"
                    value={paymentQuery}
                    onChange={(e) => setPaymentQuery(e.target.value)}
                  />
                </div>
                <select aria-label="Filter by payment status" className={selectClass} value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
                  <option value="all">All statuses</option>
                  {PAYMENT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {label(s)}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-1.5 text-xs">
                  <input type="checkbox" checked={paymentNeedsReview} onChange={(e) => setPaymentNeedsReview(e.target.checked)} />
                  Needs review only
                </label>
                <Button type="submit" size="sm" variant="outline">
                  Search
                </Button>
              </form>
            }
          />
        ))}

      {activeTab === "commission" && (
        <Card className="max-w-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Percent className="h-4 w-4 text-primary" />
              Platform Commission
            </CardTitle>
            <CardDescription>
              Fixed by the server and read-only here: PixelMart keeps {commissionPercent}% of every sale and sellers keep{" "}
              {100 - commissionPercent}%.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {commissionLoading || overviewLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="flex items-center justify-between rounded-xl bg-muted/50 px-4 py-2.5">
                  <span>Platform fee</span>
                  <span className="font-semibold">{commissionPercent}%</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-muted/50 px-4 py-2.5">
                  <span>Seller share</span>
                  <span className="font-semibold">{100 - commissionPercent}%</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-muted/50 px-4 py-2.5">
                  <span>Commission earned (net of refunds)</span>
                  <span className="font-semibold text-mint">{formatMoney(platformCommission)}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-muted/50 px-4 py-2.5">
                  <span>Seller earnings (net of refunds)</span>
                  <span className="font-semibold">{formatMoney(ovOrders.sellerNet ?? 0)}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {commission?.appliesTo
                    ? `${String(commission.appliesTo)} `
                    : ""}
                  The rate is a server constant; changing it requires a backend release.
                </p>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === "reviews" && (
        <DataTable
          title="Review Moderation"
          description="Hide, restore, or delete reviews. Every action needs a reason."
          columns={reviewColumns}
          data={reviews}
          rowKey={(row, idx) => getId(row) || String(idx)}
          loading={reviewsLoading}
          error={reviewsError}
          onRetry={loadReviews}
          emptyTitle="No reviews match these filters"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <select aria-label="Filter by review status" className={selectClass} value={reviewStatus} onChange={(e) => setReviewStatus(e.target.value)}>
                <option value="all">All statuses</option>
                {REVIEW_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {label(s)}
                  </option>
                ))}
              </select>
              <select aria-label="Filter by rating" className={selectClass} value={reviewRating} onChange={(e) => setReviewRating(e.target.value)}>
                <option value="all">All ratings</option>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={String(n)}>
                    {n} star{n === 1 ? "" : "s"}
                  </option>
                ))}
              </select>
            </div>
          }
        />
      )}

      {/* Shared confirmation / reason dialog */}
      <DashboardDialog
        open={Boolean(reasonDialog)}
        onOpenChange={(open) => !open && !reasonBusy && setReasonDialog(null)}
        title={reasonDialog?.title ?? ""}
        description={reasonDialog?.description}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submitReasonDialog();
          }}
        >
          {reasonError && (
            <div role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive">
              {reasonError}
            </div>
          )}
          {reasonDialog?.amount && (
            <div className="space-y-2">
              <Label htmlFor="reason-amount">
                {reasonDialog.amount.label} (max {formatMoney(reasonDialog.amount.max)})
              </Label>
              <Input
                id="reason-amount"
                type="number"
                min={0.01}
                step="0.01"
                max={reasonDialog.amount.max}
                value={reasonAmount}
                onChange={(e) => setReasonAmount(e.target.value)}
              />
              {reasonTouched && amountProblem && <p className="text-xs text-destructive">{amountProblem}</p>}
            </div>
          )}
          {reasonDialog?.reasonLabel && (
            <div className="space-y-2">
              <Label htmlFor="reason-text">{reasonDialog.reasonLabel}</Label>
              <textarea
                id="reason-text"
                rows={3}
                maxLength={1000}
                className={textareaClass}
                placeholder={reasonDialog.reasonPlaceholder}
                aria-invalid={Boolean(reasonTouched && reasonProblem)}
                value={reasonText}
                onChange={(e) => setReasonText(e.target.value)}
              />
              {reasonTouched && reasonProblem && <p className="text-xs text-destructive">{reasonProblem}</p>}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReasonDialog(null)} disabled={reasonBusy}>
              Cancel
            </Button>
            <Button type="submit" variant={reasonDialog?.destructive ? "destructive" : "default"} disabled={reasonBusy}>
              {reasonBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              {reasonDialog?.confirmLabel}
            </Button>
          </div>
        </form>
      </DashboardDialog>

      {/* Order details */}
      <DashboardDialog
        open={Boolean(orderDetail)}
        onOpenChange={(open) => !open && setOrderDetail(null)}
        title={orderDetail ? `Order #${orderNo(orderDetail)}` : "Order"}
        description="Read-only. Order status changes only through verified Stripe events and refunds."
      >
        {orderDetail && (
          <div className="space-y-3 text-sm">
            {orderDetailError && <p className="text-xs text-destructive">{orderDetailError}</p>}
            <div className="flex items-center justify-between px-1">
              <span className="text-muted-foreground">Status</span>
              <StatusBadge status={lowerStatus(orderDetail.status)} />
            </div>
            <div className="flex items-center justify-between px-1">
              <span className="text-muted-foreground">Buyer</span>
              <span className="text-right text-xs">
                {String((orderDetail.buyer as RecordItem | undefined)?.name ?? "—")}
                <br />
                {String((orderDetail.buyer as RecordItem | undefined)?.email ?? "")}
              </span>
            </div>
            <ul className="space-y-1.5 rounded-xl border border-border p-3">
              {(Array.isArray(orderDetail.items) ? (orderDetail.items as RecordItem[]) : []).map((item, idx) => (
                <li key={String(item.id ?? idx)} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{String(item.title ?? "Product")}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {String((item.seller as RecordItem | undefined)?.name ?? (item.seller as RecordItem | undefined)?.shopName ?? "Seller")}
                      {" · "}× {String(item.quantity ?? 1)}
                      {item.status ? ` · ${label(lowerStatus(item.status))}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0">{formatMoney(item.lineTotal ?? item.unitPrice)}</span>
                </li>
              ))}
            </ul>
            {[
              ["Subtotal", formatMoney(orderDetail.subtotal ?? orderDetail.total)],
              ["Order total", formatMoney(orderDetail.total)],
              ...(["paid", "fulfilled", "partially_refunded", "refunded"].includes(lowerStatus(orderDetail.status))
                ? [["Platform fee", formatMoney(orderDetail.platformFee ?? Number(orderDetail.total ?? 0) * (commissionPercent / 100))]]
                : []),
              ...(Number(orderDetail.refundedAmount ?? 0) > 0 ? [["Refunded", `−${formatMoney(orderDetail.refundedAmount)}`]] : []),
              ["Created", formatDate(orderDetail.createdAt)],
              ...(orderDetail.paidAt ? [["Paid", formatDate(orderDetail.paidAt)]] : []),
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between px-1">
                <span className="text-muted-foreground">{k}</span>
                <span>{v}</span>
              </div>
            ))}
            <div className="flex items-center justify-between px-1">
              <span className="text-muted-foreground">Payment</span>
              {orderDetailLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              ) : txOf(orderDetail) ? (
                <StatusBadge status={lowerStatus(txOf(orderDetail)?.status)} />
              ) : (
                <span className="text-xs text-muted-foreground">Not started</span>
              )}
            </div>
            {Array.isArray(orderDetail.paymentAttempts) && (orderDetail.paymentAttempts as RecordItem[]).length > 1 && (
              <div className="rounded-xl border border-border p-3">
                <p className="mb-1.5 text-xs font-semibold">Payment attempts</p>
                <ul className="space-y-1 text-xs">
                  {(orderDetail.paymentAttempts as RecordItem[]).map((a, idx) => (
                    <li key={String(a.id ?? idx)} className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        {formatDate(a.createdAt)} · {refOf(a)}
                      </span>
                      <StatusBadge status={lowerStatus(a.status)} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {Boolean(txOf(orderDetail)?.failureMessage) && (
              <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {String(txOf(orderDetail)?.failureMessage)}
              </p>
            )}
          </div>
        )}
      </DashboardDialog>

      {/* Payment details */}
      <DashboardDialog
        open={Boolean(paymentDetail)}
        onOpenChange={(open) => !open && setPaymentDetail(null)}
        title={paymentDetail ? `Payment for #${orderNo(paymentDetail, paymentDetail.orderId)}` : "Payment"}
        description="Payments are confirmed only by Stripe. There is no manual 'mark as paid'."
      >
        {paymentDetail && (
          <div className="space-y-3 text-sm">
            {[
              ["Status", <StatusBadge key="s" status={lowerStatus(paymentDetail.status)} />],
              ["Verification", verificationOf(paymentDetail) ? label(verificationOf(paymentDetail)) : "—"],
              ["Amount", formatMoney(paymentDetail.amount)],
              ["Provider reference", `${String(paymentDetail.provider ?? "stripe")} ${refOf(paymentDetail)}`],
              ...(paymentDetail.verifiedBy
                ? [["Confirmed by", paymentDetail.verifiedBy === "stripe_webhook" ? "Stripe webhook" : "Stripe checkout session"]]
                : []),
              ["Platform fee", formatMoney(paymentDetail.commission ?? 0)],
              ["Created", formatDate(paymentDetail.createdAt)],
            ].map(([k, v]) => (
              <div key={String(k)} className="flex items-center justify-between px-1">
                <span className="text-muted-foreground">{k}</span>
                <span>{v}</span>
              </div>
            ))}
            {Boolean(paymentDetail.failureMessage) && (
              <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">{String(paymentDetail.failureMessage)}</p>
            )}
            {Boolean(paymentDetail.needsReview) && (
              <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
                Needs review: {String(paymentDetail.reviewReason || "flagged by the payment checks")}
              </p>
            )}
            {Array.isArray(paymentDetail.refunds) && (paymentDetail.refunds as RecordItem[]).length > 0 && (
              <div className="rounded-xl border border-border p-3">
                <p className="mb-1.5 text-xs font-semibold">Refunds</p>
                <ul className="space-y-1 text-xs">
                  {(paymentDetail.refunds as RecordItem[]).map((r, idx) => (
                    <li key={idx} className="flex justify-between gap-2">
                      <span className="text-muted-foreground">
                        {formatDate(r.createdAt)} · {String(r.reason || r.source || "refund")}
                      </span>
                      <span>−{formatMoney(r.amount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {refundable(paymentDetail) > 0 && (
              <Button variant="destructive" className="w-full" onClick={() => confirmRefund(paymentDetail)}>
                <RotateCcw className="h-4 w-4" />
                Refund…
              </Button>
            )}
          </div>
        )}
      </DashboardDialog>

      {/* Reject Product Modal */}
      <DashboardDialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => !open && actionBusyId === null && setRejectTarget(null)}
        title="Reject Product"
        description={
          rejectTarget
            ? `Tell the seller why "${titleOf(rejectTarget)}" was rejected. They will see this reason in their dashboard.`
            : undefined
        }
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void handleRejectProduct();
          }}
        >
          {dialogError && (
            <div role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive">
              {dialogError}
            </div>
          )}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="reject-reason">Rejection reason (required)</Label>
              <span
                className={cn(
                  "text-[11px]",
                  rejectReason.trim().length >= MIN_REJECTION_REASON_LENGTH ? "text-mint" : "text-muted-foreground"
                )}
              >
                {rejectReason.trim().length}/{MIN_REJECTION_REASON_LENGTH} min
              </span>
            </div>
            <textarea
              id="reject-reason"
              rows={4}
              required
              maxLength={1000}
              aria-invalid={Boolean(rejectTouched && rejectError)}
              aria-describedby={rejectTouched && rejectError ? "reject-reason-error" : undefined}
              className={textareaClass}
              placeholder="e.g. The download archive is missing the Figma source file promised in the description."
              value={rejectReason}
              onChange={(e) => {
                setRejectReason(e.target.value);
                if (rejectTouched) setRejectError(rejectionReasonError(e.target.value));
              }}
            />
            {rejectTouched && rejectError && (
              <p id="reject-reason-error" className="text-xs text-destructive">
                {rejectError}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRejectTarget(null)} disabled={actionBusyId !== null}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={!rejectTarget || actionBusyId === getId(rejectTarget) || Boolean(rejectTouched && rejectionReasonError(rejectReason))}
            >
              {rejectTarget && actionBusyId === getId(rejectTarget) && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm Rejection
            </Button>
          </div>
        </form>
      </DashboardDialog>

      {/* Archive Product Modal */}
      <DashboardDialog
        open={Boolean(archiveTarget)}
        onOpenChange={(open) => !open && actionBusyId === null && setArchiveTarget(null)}
        title="Archive Product"
        description={
          archiveTarget
            ? `"${titleOf(archiveTarget)}" will be hidden from the marketplace. Existing buyers keep their downloads.`
            : undefined
        }
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void handleArchiveProduct();
          }}
        >
          {dialogError && (
            <div role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive">
              {dialogError}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="archive-reason">Note for the seller (optional)</Label>
            <textarea
              id="archive-reason"
              rows={3}
              maxLength={1000}
              className={textareaClass}
              placeholder="e.g. Discontinued template replaced by a newer version"
              value={archiveReason}
              onChange={(e) => setArchiveReason(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setArchiveTarget(null)} disabled={actionBusyId !== null}>
              Cancel
            </Button>
            <Button type="submit" disabled={!archiveTarget || actionBusyId === getId(archiveTarget)}>
              {archiveTarget && actionBusyId === getId(archiveTarget) && <Loader2 className="h-4 w-4 animate-spin" />}
              Archive Product
            </Button>
          </div>
        </form>
      </DashboardDialog>

      {/* Delete Product Modal */}
      <DashboardDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && actionBusyId === null && setDeleteTarget(null)}
        title="Delete Product Permanently"
        description={
          deleteTarget
            ? `"${titleOf(deleteTarget)}", its reviews and its stored files will be removed. This cannot be undone. Products that have been purchased must be archived instead.`
            : undefined
        }
      >
        <div className="space-y-4">
          {dialogError && (
            <div role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive">
              {dialogError}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)} disabled={actionBusyId !== null}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={!deleteTarget || actionBusyId === getId(deleteTarget)}
              onClick={() => void handleDeleteProduct()}
            >
              {deleteTarget && actionBusyId === getId(deleteTarget) ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              Delete Permanently
            </Button>
          </div>
        </div>
      </DashboardDialog>
    </div>
  );
}

const ADMIN_TITLES: Record<string, string> = {
  overview: "Admin Dashboard",
  users: "Users & Roles",
  sellers: "Seller Applications",
  products: "Products",
  orders: "Orders",
  payments: "Payments",
  commission: "Commission",
  reviews: "Reviews & Ratings",
  buyers: "Buyers",
  "seller-accounts": "Sellers",
  approvals: "Product Approvals",
  analytics: "Reports & Analytics",
  notifications: "Notifications",
  profile: "Profile",
  settings: "Settings",
};

function AlertNote() {
  return <ShieldCheck className="h-5 w-5 shrink-0 text-primary" aria-hidden />;
}
