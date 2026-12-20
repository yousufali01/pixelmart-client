"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Download,
  History,
  Eye,
  KeyRound,
  Package,
  Loader2,
  MessageSquare,
  Pencil,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
  User,
} from "lucide-react";

import { DashboardDialog } from "@/components/dashboard/DashboardDialog";
import { AccountSettings } from "@/components/dashboard/AccountSettings";
import { TrendChart } from "@/components/dashboard/Charts";
import { NotificationsPanel } from "@/components/dashboard/Notifications";
import { DataTable, type ColumnDef } from "@/components/dashboard/DataTable";
import { StatCard } from "@/components/dashboard/StatCard";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import {
  ApiError,
  apiRequest,
  extractArray,
  formatDate,
  formatMoney,
  getId,
} from "@/lib/dashboard-api";
import { startStripeCheckout } from "@/lib/checkout";
import {
  availabilityOf,
  formatFileSize,
  orderDownloadLabel,
  startDownload,
  toLibraryItem,
  type LibraryItem,
} from "@/lib/downloads";
import { validatePassword } from "@/lib/password";
import { BUYER_SECTIONS, useDashboardTab } from "@/lib/dashboard-sections";
import { useToast } from "@/providers/ToastProvider";

const PHONE_MAX = 30;
const PHONE_PATTERN = /^[0-9+\-()\s]+$/;
const BIO_MAX = 500;

interface BuyerDashboardClientProps {
  /** Tab opened by a section route such as /dashboard/buyer/purchases. */
  initialTab?: string;
  initialUser: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

type RecordItem = Record<string, unknown>;

/** Per-file download state, keyed `${orderId}:${itemId}:${fileIndex}`. */
type DownloadState = { status: "loading" } | { status: "started"; fileName: string } | { status: "error"; message: string };

const fileKey = (orderId: string, itemId: string, fileIndex: number) => `${orderId}:${itemId}:${fileIndex}`;

/** GET /orders → `total` (what the buyer was charged; the backend has no coupons, so it equals `subtotal`). */
function orderTotal(order: RecordItem): unknown {
  return order.total;
}

/** Order statuses that mean the buyer actually paid (backend Order.status). */
const PAID_ORDER_STATUSES = ["paid", "fulfilled", "partially_refunded"];
/** Orders the backend accepts as proof of purchase for a review (reviewService.REVIEWABLE_ORDER_STATUSES). */
const REVIEWABLE_ORDER_STATUSES = ["paid", "fulfilled", "partially_refunded"];

const statusOf = (row: RecordItem | null | undefined) => String(row?.status ?? "").toLowerCase();

/** A product the buyer bought in one paid order. */
interface Purchase {
  key: string;
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  itemId: string;
  productId: string;
  title: string;
  slug: string;
  lineTotal: number;
  purchasedAt: unknown;
}

/** Maps GET /dashboard/buyer `recentPurchases` / `reviewablePurchases` entries. */
function toPurchase(row: RecordItem): Purchase {
  const orderId = String(row.orderId ?? "");
  const productId = String(row.productId ?? "");
  return {
    key: `${orderId}:${String(row.itemId ?? productId)}`,
    orderId,
    orderNumber: String(row.orderNumber ?? orderId),
    orderStatus: String(row.orderStatus ?? "paid").toLowerCase(),
    itemId: String(row.itemId ?? ""),
    productId,
    title: String(row.title ?? "Digital product"),
    slug: String(row.slug ?? ""),
    lineTotal: Number(row.lineTotal ?? row.unitPrice ?? 0),
    purchasedAt: row.purchasedAt,
  };
}

function purchasesOf(orders: RecordItem[]): Purchase[] {
  const out: Purchase[] = [];
  for (const order of orders) {
    if (!PAID_ORDER_STATUSES.includes(statusOf(order))) continue;
    for (const item of orderItems(order)) {
      if (String(item.status ?? "").toLowerCase() === "refunded") continue;
      const orderId = getId(order);
      const itemId = String(item.id ?? item._id ?? "");
      out.push({
        key: `${orderId}:${itemId}`,
        orderId,
        orderNumber: String(order.orderNumber ?? orderId),
        orderStatus: statusOf(order),
        itemId,
        productId: String(item.productId ?? ""),
        title: String(item.title ?? "Digital product"),
        slug: String(item.slug ?? ""),
        lineTotal: Number(item.lineTotal ?? item.unitPrice ?? 0),
        purchasedAt: order.paidAt ?? order.createdAt,
      });
    }
  }
  return out.sort((a, b) => new Date(String(b.purchasedAt)).getTime() - new Date(String(a.purchasedAt)).getTime());
}

const MIN_REVIEW_COMMENT = 10;

function orderItems(order: RecordItem): RecordItem[] {
  return Array.isArray(order.items) ? (order.items as RecordItem[]) : [];
}

export function BuyerDashboardClient({ initialUser, initialTab }: BuyerDashboardClientProps) {
  const { toast } = useToast();
  const router = useRouter();

  // Aggregated stats (GET /dashboard/buyer, MongoDB aggregation)
  const [stats, setStats] = React.useState<RecordItem | null>(null);
  const [statsLoading, setStatsLoading] = React.useState(true);
  const [activeTab, setActiveTab] = useDashboardTab("/dashboard/buyer", BUYER_SECTIONS, "overview", initialTab);

  // Orders & Purchases
  const [orders, setOrders] = React.useState<RecordItem[]>([]);
  const [ordersLoading, setOrdersLoading] = React.useState(true);
  const [ordersError, setOrdersError] = React.useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = React.useState<RecordItem | null>(null);
  const [orderPayment, setOrderPayment] = React.useState<RecordItem | null>(null);
  const [orderPaymentLoading, setOrderPaymentLoading] = React.useState(false);
  const [payingOrderId, setPayingOrderId] = React.useState<string | null>(null);
  const [payError, setPayError] = React.useState<{ orderId: string; message: string } | null>(null);

  // Downloads
  const [downloads, setDownloads] = React.useState<LibraryItem[]>([]);
  const [downloadsLoading, setDownloadsLoading] = React.useState(true);
  const [downloadsError, setDownloadsError] = React.useState<string | null>(null);
  const [downloadStates, setDownloadStates] = React.useState<Record<string, DownloadState>>({});

  // Reviews
  const [reviews, setReviews] = React.useState<RecordItem[]>([]);
  const [reviewsLoading, setReviewsLoading] = React.useState(true);
  const [reviewsError, setReviewsError] = React.useState<string | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = React.useState(false);
  const [editingReview, setEditingReview] = React.useState<RecordItem | null>(null);
  const [reviewTarget, setReviewTarget] = React.useState("");
  const [deletingReview, setDeletingReview] = React.useState<RecordItem | null>(null);
  const [reviewDeleteBusy, setReviewDeleteBusy] = React.useState(false);
  const [reviewDeleteError, setReviewDeleteError] = React.useState<string | null>(null);
  const [reviewRating, setReviewRating] = React.useState("5");
  const [reviewTitle, setReviewTitle] = React.useState("");
  const [reviewComment, setReviewComment] = React.useState("");
  const [reviewSaving, setReviewSaving] = React.useState(false);
  const [reviewFormError, setReviewFormError] = React.useState<string | null>(null);

  // Profile
  const [profileName, setProfileName] = React.useState(initialUser.name);
  const [profileEmail, setProfileEmail] = React.useState(initialUser.email);
  const [profileImage, setProfileImage] = React.useState("");
  const [profilePhone, setProfilePhone] = React.useState("");
  const [profileBio, setProfileBio] = React.useState("");
  const [profileMeta, setProfileMeta] = React.useState<{ role: string; createdAt: unknown; emailVerified: boolean } | null>(
    null
  );
  const [profileMsg, setProfileMsg] = React.useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [profileSaving, setProfileSaving] = React.useState(false);

  // Password change
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [passwordMsg, setPasswordMsg] = React.useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [passwordSaving, setPasswordSaving] = React.useState(false);

  const loadOrders = React.useCallback(async () => {
    setOrdersLoading(true);
    setOrdersError(null);
    try {
      const res = await apiRequest<unknown>("/orders?limit=50");
      setOrders(extractArray(res.data));
    } catch (err) {
      setOrdersError(err instanceof Error ? err.message : "Failed to load orders.");
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const loadDownloads = React.useCallback(async () => {
    setDownloadsLoading(true);
    setDownloadsError(null);
    try {
      const res = await apiRequest<unknown>("/downloads");
      setDownloads(
        extractArray(res.data)
          .map(toLibraryItem)
          .filter((item): item is LibraryItem => item !== null)
      );
    } catch (err) {
      setDownloadsError(err instanceof Error ? err.message : "Failed to load downloads.");
    } finally {
      setDownloadsLoading(false);
    }
  }, []);

  const loadReviews = React.useCallback(async () => {
    setReviewsLoading(true);
    setReviewsError(null);
    try {
      const res = await apiRequest<unknown>("/reviews/mine?limit=50");
      setReviews(extractArray(res.data));
    } catch (err) {
      setReviewsError(err instanceof Error ? err.message : "Failed to load reviews.");
    } finally {
      setReviewsLoading(false);
    }
  }, []);

  const loadStats = React.useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await apiRequest<RecordItem>("/dashboard/buyer");
      setStats(res.data ?? null);
    } catch {
      // Cards fall back to totals computed from the buyer's own orders.
      setStats(null);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadProfile = React.useCallback(async () => {
    try {
      const res = await apiRequest<RecordItem>("/auth/me");
      const u = (res.data?.user as RecordItem | undefined) ?? res.data;
      if (u?.name) setProfileName(String(u.name));
      if (u?.email) setProfileEmail(String(u.email));
      setProfileImage(u?.image ? String(u.image) : "");
      setProfilePhone(typeof u?.phone === "string" ? u.phone : "");
      setProfileBio(typeof u?.bio === "string" ? u.bio : "");
      setProfileMeta({ role: String(u?.role ?? initialUser.role), createdAt: u?.createdAt, emailVerified: Boolean(u?.emailVerified) });
    } catch {
      // Keep the session values the page was rendered with.
    }
  }, [initialUser.role]);

  React.useEffect(() => {
    void loadOrders();
    void loadDownloads();
    void loadReviews();
    void loadProfile();
    void loadStats();
  }, [loadOrders, loadDownloads, loadReviews, loadProfile, loadStats]);

  // A confirmed payment on the success page asks open buyer views to refresh.
  React.useEffect(() => {
    const refresh = () => {
      void loadOrders();
      void loadDownloads();
      void loadStats();
    };
    window.addEventListener("pixelmart-orders-updated", refresh);
    return () => window.removeEventListener("pixelmart-orders-updated", refresh);
  }, [loadOrders, loadDownloads, loadStats]);

  // Fallbacks from the buyer's own orders, used only if GET /dashboard/buyer is unavailable.
  const paidOrders = orders.filter((o) => PAID_ORDER_STATUSES.includes(statusOf(o)));
  const totalPurchases = stats ? Number(stats.totalPurchases ?? stats.ordersCount ?? 0) : paidOrders.length;
  const totalOrdersPlaced = stats ? Number(stats.totalOrdersAll ?? orders.length) : orders.length;
  const totalSpent = stats
    ? Number(stats.totalSpent ?? 0)
    : paidOrders.reduce((sum, o) => sum + Number(orderTotal(o) ?? 0), 0);
  const reviewsCount = stats ? Number(stats.reviewsCount ?? reviews.length) : reviews.length;

  // Each library row carries the server's own `downloadable` decision.
  const libraryDownloadable = new Set(
    downloads.filter((d) => availabilityOf(d).state === "available").map((d) => d.productId)
  ).size;
  const downloadableProducts =
    stats?.downloadableProductsCount != null ? Number(stats.downloadableProductsCount) : libraryDownloadable;

  // Signed downloads used so far: the server's count, else the library's per-item counters.
  const totalDownloads =
    stats?.totalDownloads != null
      ? Number(stats.totalDownloads)
      : downloads.reduce((sum, d) => sum + Number(d.usedCount ?? 0), 0);

  const purchases = React.useMemo(() => purchasesOf(orders), [orders]);
  const recentPurchases = React.useMemo(
    () =>
      Array.isArray(stats?.recentPurchases)
        ? (stats.recentPurchases as RecordItem[]).map(toPurchase)
        : purchases.slice(0, 5),
    [stats, purchases]
  );

  const reviewedKeys = React.useMemo(
    () => new Set(reviews.map((r) => `${String(r.orderId ?? "")}:${String(r.productId ?? "")}`)),
    [reviews]
  );
  /** Purchases the backend will accept a new review for: paid order, not reviewed yet. */
  const reviewablePurchases = React.useMemo(() => {
    // Prefer the server's list (it knows refunds); drop anything reviewed since it loaded.
    if (Array.isArray(stats?.reviewablePurchases)) {
      return (stats.reviewablePurchases as RecordItem[])
        .map(toPurchase)
        .filter((p) => !reviewedKeys.has(`${p.orderId}:${p.productId}`));
    }
    const seen = new Set<string>();
    return purchases.filter((p) => {
      const key = `${p.orderId}:${p.productId}`;
      if (!REVIEWABLE_ORDER_STATUSES.includes(p.orderStatus) || reviewedKeys.has(key) || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [stats, purchases, reviewedKeys]);

  /** Downloads one file of one order item; only that file's button shows a spinner or error. */
  const handleDownload = async (orderId: string, itemId: string, fileIndex: number) => {
    const key = fileKey(orderId, itemId, fileIndex);
    if (downloadStates[key]?.status === "loading") return;
    setDownloadStates((prev) => ({ ...prev, [key]: { status: "loading" } }));
    try {
      const { fileName } = await startDownload(orderId, itemId, fileIndex);
      setDownloadStates((prev) => ({ ...prev, [key]: { status: "started", fileName } }));
      // Refresh remaining-download counts now that the backend has recorded it.
      void loadDownloads();
    } catch (err) {
      const message =
        err instanceof ApiError && err.status === 401
          ? "Your session expired. Please sign in again."
          : err instanceof Error
            ? err.message
            : "Unable to start the download.";
      setDownloadStates((prev) => ({ ...prev, [key]: { status: "error", message } }));
      void loadDownloads();
    }
  };

  /** Download controls for one order item: one button per file, each with its own state. */
  const renderFileButtons = (item: LibraryItem) => {
    const availability = availabilityOf(item);
    if (availability.state !== "available") return null;
    return (
      <div className="flex flex-col items-end gap-1.5">
        {item.files.map((file) => {
          const key = fileKey(item.orderId, item.itemId, file.index);
          const state = downloadStates[key];
          const loading = state?.status === "loading";
          return (
            <div key={key} className="flex flex-col items-end gap-1">
              <Button
                size="sm"
                variant="outline"
                disabled={loading}
                aria-busy={loading}
                onClick={() => void handleDownload(item.orderId, item.itemId, file.index)}
                title={file.fileName}
              >
                {loading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                <span className="max-w-[160px] truncate">
                  {loading ? "Preparing…" : item.files.length > 1 ? file.fileName : "Download"}
                </span>
              </Button>
              {state?.status === "error" && (
                <p role="alert" className="max-w-[240px] text-right text-[11px] text-destructive">
                  {state.message}
                </p>
              )}
              {state?.status === "started" && (
                <p role="status" className="text-[11px] text-mint">
                  Download started
                </p>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  /** Opens an order and loads its payment record (status, decline reason, refunds). */
  const openOrder = (order: RecordItem) => {
    setSelectedOrder(order);
    setPayError(null);
    // GET /orders attaches the latest payment as `transaction`; fetch it only if missing.
    if (order.transaction !== undefined) {
      setOrderPayment((order.transaction as RecordItem | null) ?? null);
      return;
    }
    setOrderPayment(null);
    const paymentId = String(order.paymentId ?? "");
    if (!paymentId) return;
    setOrderPaymentLoading(true);
    apiRequest<RecordItem>(`/payments/${encodeURIComponent(paymentId)}`)
      .then((res) => setOrderPayment(res.data ?? null))
      .catch(() => setOrderPayment(null))
      .finally(() => setOrderPaymentLoading(false));
  };

  /** Resumes Stripe Checkout for an unpaid or failed order (the backend reuses an open session). */
  const completePayment = async (order: RecordItem) => {
    const orderId = getId(order);
    setPayingOrderId(orderId);
    setPayError(null);
    try {
      const url = await startStripeCheckout({
        orderId,
        productIds: orderItems(order).map((i) => String(i.productId ?? "")).filter(Boolean),
        fromCart: false,
      });
      window.location.assign(url);
    } catch (err) {
      setPayError({ orderId, message: err instanceof Error ? err.message : "Unable to start payment." });
      setPayingOrderId(null);
    }
  };

  const openNewReview = (target?: Purchase) => {
    setEditingReview(null);
    setReviewTarget(target ? `${target.orderId}:${target.productId}` : (reviewablePurchases[0] ? `${reviewablePurchases[0].orderId}:${reviewablePurchases[0].productId}` : ""));
    setReviewRating("5");
    setReviewTitle("");
    setReviewComment("");
    setReviewFormError(null);
    setReviewModalOpen(true);
  };

  const openEditReview = (rev: RecordItem) => {
    setEditingReview(rev);
    setReviewRating(String(rev.rating ?? 5));
    setReviewTitle(String(rev.title ?? ""));
    setReviewComment(String(rev.comment ?? rev.body ?? ""));
    setReviewFormError(null);
    setReviewModalOpen(true);
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewFormError(null);
    const ratingNum = Number(reviewRating);
    const [targetOrderId, targetProductId] = reviewTarget.split(":");
    if (!editingReview && (!targetOrderId || !targetProductId)) {
      setReviewFormError("Choose a purchased product to review.");
      return;
    }
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      setReviewFormError("Rating must be between 1 and 5.");
      return;
    }
    if (reviewTitle.trim().length > 120) {
      setReviewFormError("Headline must be at most 120 characters.");
      return;
    }
    if (reviewComment.trim().length < MIN_REVIEW_COMMENT) {
      setReviewFormError(`Review comment must be at least ${MIN_REVIEW_COMMENT} characters.`);
      return;
    }
    if (reviewComment.trim().length > 2000) {
      setReviewFormError("Review comment must be at most 2000 characters.");
      return;
    }

    setReviewSaving(true);
    try {
      if (editingReview) {
        await apiRequest(`/reviews/${getId(editingReview)}`, {
          method: "PATCH",
          body: JSON.stringify({
            rating: ratingNum,
            title: reviewTitle.trim(),
            comment: reviewComment.trim(),
          }),
        });
      } else {
        // Verified purchase: the backend checks this order is paid and belongs to the buyer.
        await apiRequest(`/products/${encodeURIComponent(targetProductId)}/reviews`, {
          method: "POST",
          body: JSON.stringify({
            orderId: targetOrderId,
            rating: ratingNum,
            title: reviewTitle.trim(),
            comment: reviewComment.trim(),
          }),
        });
      }
      setReviewModalOpen(false);
      toast.success(editingReview ? "Review updated" : "Review published", "Thanks for sharing your feedback.");
      await Promise.all([loadReviews(), loadStats()]);
    } catch (err) {
      setReviewFormError(err instanceof Error ? err.message : "Failed to save review.");
    } finally {
      setReviewSaving(false);
    }
  };

  const handleDeleteReview = async () => {
    if (!deletingReview) return;
    setReviewDeleteBusy(true);
    setReviewDeleteError(null);
    try {
      await apiRequest(`/reviews/${encodeURIComponent(getId(deletingReview))}`, { method: "DELETE" });
      setDeletingReview(null);
      toast.success("Review deleted", "Your review was removed.");
      await Promise.all([loadReviews(), loadStats()]);
    } catch (err) {
      setReviewDeleteError(err instanceof Error ? err.message : "Failed to delete review.");
    } finally {
      setReviewDeleteBusy(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    const name = profileName.trim();
    const image = profileImage.trim();
    if (name.length < 2 || name.length > 80) {
      setProfileMsg({ type: "err", text: "Name must be between 2 and 80 characters." });
      return;
    }
    if (image && !/^https?:\/\/\S+$/i.test(image)) {
      setProfileMsg({ type: "err", text: "Avatar must be a full http(s) image URL, or left empty." });
      return;
    }
    const phone = profilePhone.trim();
    const bio = profileBio.trim();
    if (phone && (phone.length > PHONE_MAX || !PHONE_PATTERN.test(phone))) {
      setProfileMsg({ type: "err", text: "Phone may contain only digits, spaces, +, - and brackets (max 30)." });
      return;
    }
    if (bio.length > BIO_MAX) {
      setProfileMsg({ type: "err", text: `Bio must be ${BIO_MAX} characters or fewer.` });
      return;
    }
    setProfileSaving(true);
    try {
      // PATCH /auth/me accepts { name, image, phone, bio }; empty strings clear them.
      // Role and account status are never sent: only an admin can change them.
      const res = await apiRequest<RecordItem>("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ name, image, phone, bio }),
      });
      const u = res.data ?? {};
      setProfileName(String(u.name ?? name));
      setProfileImage(u.image ? String(u.image) : "");
      setProfilePhone(typeof u.phone === "string" ? u.phone : phone);
      setProfileBio(typeof u.bio === "string" ? u.bio : bio);
      setProfileMsg({ type: "ok", text: "Profile updated successfully." });
      toast.success("Profile updated", "Your profile has been saved.");
      // Make useSession() refetch so the header shows the new name and avatar.
      authClient.$store.notify("$sessionSignal");
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not update profile.";
      setProfileMsg({ type: "err", text: msg });
      toast.error("Profile update failed", msg);
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);
    const check = validatePassword(newPassword);
    if (!check.valid) {
      setPasswordMsg({ type: "err", text: check.message || "Password is too weak." });
      return;
    }
    setPasswordSaving(true);
    try {
      const res = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: false,
      });
      if (res.error) {
        const msg = res.error.message || "Password change failed.";
        setPasswordMsg({ type: "err", text: msg });
        toast.error("Password update failed", msg);
      } else {
        setCurrentPassword("");
        setNewPassword("");
        setPasswordMsg({ type: "ok", text: "Password changed successfully." });
        toast.success("Password updated", "Your new password is active.");
      }
    } catch {
      setPasswordMsg({ type: "err", text: "Could not change password." });
    } finally {
      setPasswordSaving(false);
    }
  };

  /** 12-month purchase activity: the backend's aggregation, else the buyer's own paid orders. */
  const activity = React.useMemo(() => {
    const keys: string[] = [];
    const now = new Date();
    for (let i = 11; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    }
    const label = (key: string, year: boolean) => {
      const [y, m] = key.split("-").map(Number);
      return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "short", ...(year ? { year: "numeric" } : {}) });
    };
    const rows = new Map(keys.map((k) => [k, { orders: 0, spent: 0 }]));
    if (Array.isArray(stats?.monthlyActivity)) {
      for (const m of stats.monthlyActivity as RecordItem[]) {
        const row = rows.get(String(m.month ?? ""));
        if (row) {
          row.orders = Number(m.orders ?? 0);
          row.spent = Number(m.spent ?? 0);
        }
      }
    } else {
      for (const o of orders) {
        if (!["paid", "fulfilled", "partially_refunded"].includes(String(o.status ?? "").toLowerCase())) continue;
        const d = new Date(String(o.paidAt ?? o.createdAt ?? ""));
        if (Number.isNaN(d.getTime())) continue;
        const row = rows.get(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
        if (!row) continue;
        row.orders += 1;
        row.spent += Number(o.total ?? 0) - Number(o.refundedAmount ?? 0);
      }
    }
    return keys.map((k) => ({ label: label(k, false), fullLabel: label(k, true), ...rows.get(k)! }));
  }, [stats, orders]);
  const activityLoading = statsLoading || (!Array.isArray(stats?.monthlyActivity) && ordersLoading);

  /** Recently accessed downloads: the backend's list, else the library sorted by last download. */
  const recentDownloads = React.useMemo(() => {
    if (Array.isArray(stats?.recentDownloads)) {
      return (stats.recentDownloads as RecordItem[]).map((d, i) => ({
        key: String(d.itemId ?? i),
        title: String(d.title ?? "Product"),
        slug: String(d.slug ?? ""),
        thumbnailUrl: String(d.thumbnailUrl ?? ""),
        at: d.lastDownloadedAt,
      }));
    }
    return downloads
      .filter((d) => d.lastDownloadedAt)
      .sort((a, b) => new Date(String(b.lastDownloadedAt)).getTime() - new Date(String(a.lastDownloadedAt)).getTime())
      .slice(0, 5)
      .map((d) => ({ key: d.key, title: d.title, slug: d.slug, thumbnailUrl: "", at: d.lastDownloadedAt }));
  }, [stats, downloads]);

  const orderColumns: ColumnDef<RecordItem>[] = [
    {
      key: "id",
      header: "Order",
      render: (row) => (
        <span className="font-mono text-xs font-medium">
          #{orderRef(row.orderNumber ?? getId(row))}
        </span>
      ),
    },
    {
      key: "product",
      header: "Product",
      render: (row) => {
        const items = orderItems(row);
        const productObj = row.product as RecordItem | undefined;
        const first = items[0]?.title ?? productObj?.title ?? row.productTitle ?? row.title ?? "Digital Asset";
        return (
          <span className="font-medium">
            {String(first)}
            {items.length > 1 && (
              <span className="ml-1 text-xs font-normal text-muted-foreground">+{items.length - 1} more</span>
            )}
          </span>
        );
      },
    },
    {
      key: "amount",
      header: "Amount",
      render: (row) => <span className="font-semibold">{formatMoney(orderTotal(row))}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => {
        const access = orderDownloadLabel(row.status);
        return (
          <div className="space-y-1">
            <StatusBadge status={String(row.status ?? "PENDING")} />
            {Boolean((row.transaction as RecordItem | null | undefined)?.status) && (
              <p className="text-[11px] text-muted-foreground">
                Payment: {String((row.transaction as RecordItem).status).replace(/_/g, " ")}
              </p>
            )}
            <p
              className={`text-[11px] ${
                access.tone === "ok" ? "text-mint" : access.tone === "off" ? "text-destructive" : "text-muted-foreground"
              }`}
            >
              {access.label}
            </p>
          </div>
        );
      },
    },
    {
      key: "date",
      header: "Date",
      render: (row) => (
        <span className="text-xs text-muted-foreground">{formatDate(row.createdAt)}</span>
      ),
    },
    {
      key: "actions",
      header: "Details",
      className: "text-right",
      render: (row) => {
        const status = String(row.status ?? "").toLowerCase();
        const id = getId(row);
        return (
          <div className="flex flex-col items-end gap-1">
            <div className="flex justify-end gap-1">
              {(status === "pending" || status === "failed") && (
                <Button size="sm" variant="outline" disabled={payingOrderId === id} onClick={() => void completePayment(row)}>
                  {payingOrderId === id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                  {status === "failed" ? "Retry payment" : "Complete payment"}
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => openOrder(row)}>
                <Eye className="h-4 w-4" />
                View
              </Button>
            </div>
            {payError?.orderId === id && (
              <p role="alert" className="max-w-[220px] text-right text-[11px] text-destructive">
                {payError.message}
              </p>
            )}
          </div>
        );
      },
    },
  ];

  const downloadColumns: ColumnDef<LibraryItem>[] = [
    {
      key: "asset",
      header: "Asset",
      render: (item) => {
        const totalSize = item.files.reduce((sum, f) => sum + f.sizeBytes, 0);
        return (
          <div className="max-w-[260px]">
            <p className="truncate font-medium">{item.title}</p>
            <p className="text-xs text-muted-foreground">
              {item.files.length} file{item.files.length === 1 ? "" : "s"}
              {totalSize > 0 && ` · ${formatFileSize(totalSize)}`}
              {item.orderNumber && ` · #${orderRef(item.orderNumber)}`}
            </p>
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Access",
      render: (item) => {
        const availability = availabilityOf(item);
        switch (availability.state) {
          case "available":
            return (
              <div className="space-y-1">
                <StatusBadge status="ACTIVE" />
                <p className="text-[11px] text-muted-foreground">
                  {availability.remaining} of {availability.max} downloads left
                </p>
              </div>
            );
          case "limit":
            return (
              <div className="space-y-1">
                <StatusBadge status="LIMIT_REACHED" />
                <p className="text-[11px] text-muted-foreground">All {availability.max} downloads used</p>
              </div>
            );
          case "revoked":
            return (
              <div className="space-y-1">
                <StatusBadge status="REVOKED" />
                <p className="text-[11px] text-destructive">{availability.reason}</p>
              </div>
            );
          case "unpaid":
            return (
              <div className="space-y-1">
                <StatusBadge status="PENDING" />
                <p className="text-[11px] text-muted-foreground">{availability.reason}</p>
              </div>
            );
          default:
            return <span className="text-xs text-muted-foreground">No files attached</span>;
        }
      },
    },
    {
      key: "date",
      header: "Purchased",
      render: (item) => (
        <div className="text-xs text-muted-foreground">
          <p>{formatDate(item.purchasedAt)}</p>
          {Boolean(item.lastDownloadedAt) && <p>Last: {formatDate(item.lastDownloadedAt)}</p>}
        </div>
      ),
    },
    {
      key: "action",
      header: "Download",
      className: "text-right",
      render: (item) => {
        const availability = availabilityOf(item);
        if (availability.state === "available") return renderFileButtons(item);
        const label =
          availability.state === "limit"
            ? "Limit reached"
            : availability.state === "revoked"
              ? "Revoked"
              : availability.state === "unpaid"
                ? "Awaiting payment"
                : "Unavailable";
        return (
          <Button size="sm" variant="outline" disabled>
            {label}
          </Button>
        );
      },
    },
  ];

  const reviewColumns: ColumnDef<RecordItem>[] = [
    {
      key: "product",
      header: "Product",
      render: (row) => {
        const prod = row.product as RecordItem | undefined;
        const title = String(prod?.title ?? "Product");
        return prod?.slug ? (
          <Link href={`/product/${String(prod.slug)}`} className="font-medium hover:text-primary">
            {title}
          </Link>
        ) : (
          <span className="font-medium">{title}</span>
        );
      },
    },
    {
      key: "rating",
      header: "Rating",
      render: (row) => (
        <span className="inline-flex items-center gap-1 font-semibold text-amber-500">
          <Star className="h-3.5 w-3.5 fill-current" />
          {String(row.rating ?? "—")}
        </span>
      ),
    },
    {
      key: "comment",
      header: "Review",
      render: (row) => {
        const reply = row.reply as RecordItem | null | undefined;
        return (
          <div className="max-w-xs space-y-1">
            {Boolean(row.title) && <p className="truncate text-xs font-medium">{String(row.title)}</p>}
            <p className="line-clamp-2 text-xs text-muted-foreground">{String(row.comment ?? "—")}</p>
            {reply?.text ? (
              <p className="line-clamp-2 border-l-2 border-primary/40 pl-2 text-[11px] text-muted-foreground">
                <span className="font-medium text-foreground">Seller reply:</span> {String(reply.text)}
              </p>
            ) : null}
            <p className="text-[11px] text-muted-foreground">{formatDate(row.updatedAt ?? row.createdAt)}</p>
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={String(row.status ?? "PUBLISHED")} />,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (row) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => openEditReview(row)}
            disabled={row.canEdit === false}
            title={row.canEdit === false ? "This purchase was refunded, so the review can only be deleted." : undefined}
            aria-label="Edit review"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            onClick={() => {
              setReviewDeleteError(null);
              setDeletingReview(row);
            }}
            aria-label="Delete review"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Buyer workspace</p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
          {BUYER_TITLES[activeTab] ?? "Buyer Dashboard"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {activeTab === "overview"
            ? `Welcome back${profileName ? `, ${profileName}` : ""}. Your purchases, downloads and reviews at a glance.`
            : "Manage your purchases, signed downloads, product reviews and account profile."}
        </p>
      </div>

      {activeTab === "overview" && (
        <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Purchases"
          value={totalPurchases}
          subtitle={`Paid · ${totalOrdersPlaced} orders placed`}
          icon={ShoppingBag}
          loading={statsLoading || ordersLoading}
        />
        <StatCard
          title="Total Spent"
          value={formatMoney(totalSpent)}
          subtitle="Paid orders only"
          icon={CheckCircle2}
          tone="mint"
          loading={statsLoading || ordersLoading}
        />
        <StatCard
          title="Total Downloads"
          value={totalDownloads}
          subtitle={`${downloadableProducts} product${downloadableProducts === 1 ? "" : "s"} ready in your library`}
          icon={Download}
          tone="navy"
          loading={statsLoading && downloadsLoading}
        />
        <StatCard
          title="My Reviews"
          value={reviewsCount}
          subtitle="Submitted feedback"
          icon={Star}
          loading={statsLoading || reviewsLoading}
        />
      </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <TrendChart
            className="xl:col-span-2"
            title="Purchase Activity"
            description="Amount spent on verified purchases, last 12 months"
            data={activity}
            series={[{ key: "spent", label: "Amount spent" }]}
            kind="area"
            loading={activityLoading}
            emptyText="No purchases in the last 12 months."
          />
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <History className="h-4 w-4 text-primary" />
                  Account Activity
                </CardTitle>
                <CardDescription>Your account at a glance.</CardDescription>
              </CardHeader>
              <CardContent>
                <dl className="divide-y divide-border text-sm">
                  {(
                    [
                      ["Member since", profileMeta ? formatDate(profileMeta.createdAt) : "…"],
                      ["Email verified", profileMeta ? (profileMeta.emailVerified ? "Yes" : "No") : "…"],
                      ["Orders placed", ordersLoading ? "…" : String(totalOrdersPlaced)],
                      ["Awaiting payment", ordersLoading ? "…" : String(orders.filter((o) => statusOf(o) === "pending").length)],
                      ["Last purchase", ordersLoading ? "…" : paidOrders[0] ? formatDate(paidOrders[0].paidAt ?? paidOrders[0].createdAt) : "—"],
                      ["Last download", recentDownloads[0] ? formatDate(recentDownloads[0].at) : "—"],
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-3 py-2.5">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          </div>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      {/* Recently purchased */}
        <Card className="xl:col-span-2">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Package className="h-4 w-4 text-primary" />
            Recently Purchased
          </CardTitle>
          <CardDescription>Your latest paid products.</CardDescription>
        </CardHeader>
        <CardContent>
          {ordersLoading ? (
            <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading purchases…
            </div>
          ) : recentPurchases.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">
              No paid purchases yet.{" "}
              <Link href="/explore" className="font-medium text-primary hover:underline">
                Explore products
              </Link>
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {recentPurchases.map((p) => {
                const reviewable = reviewablePurchases.some(
                  (r) => r.orderId === p.orderId && r.productId === p.productId
                );
                const reviewed = reviewedKeys.has(`${p.orderId}:${p.productId}`);
                return (
                  <li key={p.key} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      {p.slug ? (
                        <Link href={`/product/${p.slug}`} className="truncate font-medium hover:text-primary">
                          {p.title}
                        </Link>
                      ) : (
                        <span className="truncate font-medium">{p.title}</span>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {formatMoney(p.lineTotal)} · {formatDate(p.purchasedAt)} · #{orderRef(p.orderNumber)}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => setActiveTab("downloads")}>
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </Button>
                      {reviewable ? (
                        <Button size="sm" variant="ghost" onClick={() => openNewReview(p)}>
                          <Star className="h-3.5 w-3.5" />
                          Review
                        </Button>
                      ) : reviewed ? (
                        <span className="inline-flex items-center gap-1 px-2 text-xs text-mint">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Reviewed
                        </span>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <History className="h-4 w-4 text-primary" />
                  Download History
                </CardTitle>
                <CardDescription>Your latest signed downloads.</CardDescription>
              </CardHeader>
              <CardContent>
                {statsLoading && downloadsLoading ? (
                  <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading downloads…
                  </div>
                ) : recentDownloads.length === 0 ? (
                  <p className="py-4 text-sm text-muted-foreground">No downloads yet. Files you download will appear here.</p>
                ) : (
                  <ul className="space-y-3">
                    {recentDownloads.map((d) => (
                      <li key={d.key} className="flex items-center gap-3">
                        {d.thumbnailUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={d.thumbnailUrl} alt="" className="h-10 w-10 shrink-0 rounded-lg border border-border/70 object-cover" />
                        ) : (
                          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Download className="h-4 w-4" />
                          </span>
                        )}
                        <div className="min-w-0">
                          {d.slug ? (
                            <Link href={`/product/${d.slug}`} className="block truncate text-sm font-medium hover:text-primary">
                              {d.title}
                            </Link>
                          ) : (
                            <p className="truncate text-sm font-medium">{d.title}</p>
                          )}
                          <p className="text-xs text-muted-foreground">Downloaded {formatDate(d.at)}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <Button size="sm" variant="outline" className="mt-4 w-full" onClick={() => setActiveTab("downloads")}>
                  <Download className="h-3.5 w-3.5" />
                  Open my library
                </Button>
              </CardContent>
            </Card>
          </div>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="min-w-0 xl:col-span-2">
              <DataTable
                title="Recent Orders"
                description="Your latest orders and their payment status"
                columns={orderColumns.filter((c) => ["id", "amount", "status", "date"].includes(c.key))}
                data={orders.slice(0, 5)}
                rowKey={(row, idx) => getId(row) || String(idx)}
                loading={ordersLoading}
                error={ordersError}
                onRetry={loadOrders}
                emptyTitle="No orders yet"
                emptyDescription="Products you buy will appear here."
              />
            </div>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Star className="h-4 w-4 text-primary" />
                  Recent Reviews
                </CardTitle>
                <CardDescription>Feedback you&apos;ve left on purchases.</CardDescription>
              </CardHeader>
              <CardContent>
                {reviewsLoading ? (
                  <div className="space-y-3">
                    {[1, 2].map((i) => (
                      <div key={i} className="h-14 animate-pulse rounded-xl bg-muted" />
                    ))}
                  </div>
                ) : reviewsError ? (
                  <p className="text-sm text-destructive">{reviewsError}</p>
                ) : reviews.length === 0 ? (
                  <p className="py-4 text-sm text-muted-foreground">You haven&apos;t reviewed anything yet.</p>
                ) : (
                  <ul className="divide-y divide-border">
                    {reviews.slice(0, 3).map((r, idx) => {
                      const prod = r.product as RecordItem | undefined;
                      const rating = Math.max(0, Math.min(5, Number(r.rating ?? 0)));
                      return (
                        <li key={getId(r) || idx} className="py-3 first:pt-0 last:pb-0">
                          <div className="flex items-center justify-between gap-3">
                            <p className="truncate text-sm font-medium">{String(prod?.title ?? "Product")}</p>
                            <span className="shrink-0 text-xs font-semibold text-amber-500" aria-label={`${rating} out of 5 stars`}>
                              {"★".repeat(rating)}
                              <span className="text-muted-foreground/40">{"★".repeat(5 - rating)}</span>
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{String(r.comment ?? r.title ?? "")}</p>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <Button size="sm" variant="outline" className="mt-4 w-full" onClick={() => setActiveTab("reviews")}>
                  All my reviews
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {activeTab === "notifications" && <NotificationsPanel role="BUYER" />}
      {activeTab === "settings" && <AccountSettings mode="settings" />}


      {activeTab === "orders" && (
        <DataTable
          title="Purchases & Orders"
          description="Live order history fetched from the PixelMart backend."
          columns={orderColumns}
          data={orders}
          rowKey={(row, idx) => getId(row) || String(idx)}
          loading={ordersLoading}
          error={ordersError}
          onRetry={loadOrders}
          emptyTitle="No purchases yet"
          emptyDescription="Once you buy a digital asset, your order receipt and status will appear here."
        />
      )}

      {activeTab === "downloads" && (
        <div className="space-y-4">
          <DataTable
            title="Downloads Library"
            description="Each download uses a short-lived signed link created just for you."
            columns={downloadColumns}
            data={downloads}
            rowKey={(item) => item.key}
            loading={downloadsLoading}
            error={downloadsError}
            onRetry={loadDownloads}
            emptyTitle="No downloadable assets yet"
            emptyDescription="Your purchased UI kits, templates, and archives will be unlocked here."
          />
        </div>
      )}

      {activeTab === "reviews" && (
        <DataTable
          title="My Reviews"
          description="Manage feedback on products you have purchased."
          columns={reviewColumns}
          data={reviews}
          rowKey={(row, idx) => getId(row) || String(idx)}
          loading={reviewsLoading}
          error={reviewsError}
          onRetry={loadReviews}
          emptyTitle="No reviews written yet"
          emptyDescription={
            reviewablePurchases.length > 0
              ? `You have ${reviewablePurchases.length} purchase${reviewablePurchases.length === 1 ? "" : "s"} waiting for a review.`
              : "Share your experience with creators after purchasing an asset."
          }
          actions={
            <Button
              size="sm"
              onClick={() => openNewReview()}
              disabled={reviewablePurchases.length === 0}
              title={reviewablePurchases.length === 0 ? "Buy a product to review it, or you've reviewed every purchase." : undefined}
            >
              <Plus className="h-3.5 w-3.5" />
              Write Review
            </Button>
          }
        />
      )}

      {activeTab === "profile" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="h-4 w-4 text-primary" />
                Account Profile
              </CardTitle>
              <CardDescription>Update your name, avatar, phone and bio. Your role and account status are managed by PixelMart.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                {profileMsg && (
                  <div
                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                      profileMsg.type === "ok"
                        ? "bg-mint/15 text-mint"
                        : "bg-destructive/10 text-destructive"
                    }`}
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {profileMsg.text}
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="buyer-name">Full Name</Label>
                  <Input
                    id="buyer-name"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="buyer-image">Avatar URL</Label>
                  <div className="flex items-center gap-3">
                    {/^https?:\/\//i.test(profileImage.trim()) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={profileImage.trim()}
                        alt=""
                        className="h-10 w-10 shrink-0 rounded-full border border-border object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                        {(profileName.trim()[0] ?? "?").toUpperCase()}
                      </span>
                    )}
                    <Input
                      id="buyer-image"
                      type="url"
                      placeholder="https://… (leave empty for initials)"
                      value={profileImage}
                      onChange={(e) => setProfileImage(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="buyer-phone">
                    Phone <span className="font-normal text-muted-foreground">(optional)</span>
                  </Label>
                  <Input
                    id="buyer-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength={PHONE_MAX}
                    placeholder="+880 1700 000000"
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="buyer-bio">
                      Bio <span className="font-normal text-muted-foreground">(optional)</span>
                    </Label>
                    <span className="text-[11px] tabular-nums text-muted-foreground">
                      {profileBio.length}/{BIO_MAX}
                    </span>
                  </div>
                  <textarea
                    id="buyer-bio"
                    rows={3}
                    maxLength={BIO_MAX}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    placeholder="A few words about you"
                    value={profileBio}
                    onChange={(e) => setProfileBio(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="buyer-email">Email</Label>
                  <Input id="buyer-email" value={profileEmail} disabled />
                  <p className="text-[11px] text-muted-foreground">
                    {profileMeta?.emailVerified ? "Verified email" : "Email can't be changed here"}
                    {profileMeta ? ` · ${profileMeta.role} account` : ""}
                    {profileMeta?.createdAt ? ` · member since ${formatDate(profileMeta.createdAt)}` : ""}
                  </p>
                </div>
                <Button type="submit" disabled={profileSaving}>
                  {profileSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Profile
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <KeyRound className="h-4 w-4 text-primary" />
                Change Password
              </CardTitle>
              <CardDescription>
                Requires 6+ characters with an uppercase and a lowercase letter.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChangePassword} className="space-y-4">
                {passwordMsg && (
                  <div
                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                      passwordMsg.type === "ok"
                        ? "bg-mint/15 text-mint"
                        : "bg-destructive/10 text-destructive"
                    }`}
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {passwordMsg.text}
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="cur-pw">Current Password</Label>
                  <Input
                    id="cur-pw"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-pw">New Password</Label>
                  <Input
                    id="new-pw"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" variant="outline" disabled={passwordSaving}>
                  {passwordSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Update Password
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Order Details Dialog */}
      <DashboardDialog
        open={Boolean(selectedOrder)}
        onOpenChange={(open) => !open && setSelectedOrder(null)}
        title="Order Details"
        description={
          selectedOrder
            ? `Order #${orderRef(selectedOrder.orderNumber ?? getId(selectedOrder))}`
            : undefined
        }
      >
        {selectedOrder && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl bg-muted/50 px-4 py-3">
              <span className="text-muted-foreground">Status</span>
              <StatusBadge status={String(selectedOrder.status ?? "PENDING")} />
            </div>
            <div className="flex items-center justify-between px-1">
              <span className="text-muted-foreground">Amount</span>
              <span className="font-semibold">
                {formatMoney(orderTotal(selectedOrder))}
              </span>
            </div>
            <div className="flex items-center justify-between px-1">
              <span className="text-muted-foreground">Created</span>
              <span>{formatDate(selectedOrder.createdAt)}</span>
            </div>
            <div className="px-1 text-xs text-muted-foreground">
              {orderDownloadLabel(selectedOrder.status).label}
            </div>
            {orderItems(selectedOrder).length > 0 && (
              <ul className="space-y-2 rounded-xl border border-border/70 p-3">
                {orderItems(selectedOrder).map((orderItem, idx) => {
                  const itemId = String(orderItem.id ?? orderItem._id ?? "");
                  const libraryItem = downloads.find(
                    (d) => d.orderId === getId(selectedOrder) && d.itemId === itemId
                  );
                  const availability = libraryItem ? availabilityOf(libraryItem) : null;
                  return (
                    <li key={itemId || idx} className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{String(orderItem.title ?? "Digital product")}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatMoney(orderItem.lineTotal ?? orderItem.unitPrice)}
                          {availability?.state === "available" &&
                            ` · ${availability.remaining} of ${availability.max} downloads left`}
                          {availability?.state === "limit" && " · download limit reached"}
                          {availability?.state === "revoked" && ` · ${availability.reason}`}
                        </p>
                      </div>
                      {libraryItem ? (
                        renderFileButtons(libraryItem)
                      ) : (
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {orderDownloadLabel(selectedOrder.status).tone === "ok" ? "Not downloadable" : "Locked"}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {Number(selectedOrder.subtotal ?? 0) > Number(orderTotal(selectedOrder) ?? 0) && (
              <div className="flex items-center justify-between px-1 text-xs">
                <span className="text-muted-foreground">Subtotal / discount</span>
                <span>
                  {formatMoney(selectedOrder.subtotal)} · −
                  {formatMoney(Number(selectedOrder.subtotal) - Number(orderTotal(selectedOrder)))}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between px-1">
              <span className="text-muted-foreground">Payment</span>
              {orderPaymentLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              ) : orderPayment ? (
                <StatusBadge status={String(orderPayment.status ?? "")} />
              ) : (
                <span className="text-xs text-muted-foreground">
                  {selectedOrder.paymentId ? "Unavailable" : "Not started"}
                </span>
              )}
            </div>
            {Boolean(orderPayment?.failureMessage) && (
              <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {String(orderPayment?.failureMessage)}
              </p>
            )}
            {Number(selectedOrder.refundedAmount ?? orderPayment?.refundedAmount ?? 0) > 0 && (
              <div className="flex items-center justify-between px-1 text-xs">
                <span className="text-muted-foreground">Refunded</span>
                <span>
                  {formatMoney(selectedOrder.refundedAmount ?? orderPayment?.refundedAmount)}
                  {orderPayment?.refundedAt ? ` · ${formatDate(orderPayment.refundedAt)}` : ""}
                </span>
              </div>
            )}
            {Boolean(selectedOrder.paidAt) && (
              <div className="flex items-center justify-between px-1">
                <span className="text-muted-foreground">Paid</span>
                <span>{formatDate(selectedOrder.paidAt)}</span>
              </div>
            )}
            {["pending", "failed"].includes(String(selectedOrder.status ?? "").toLowerCase()) && (
              <Button
                className="w-full"
                disabled={payingOrderId === getId(selectedOrder)}
                onClick={() => void completePayment(selectedOrder)}
              >
                {payingOrderId === getId(selectedOrder) ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
                {String(selectedOrder.status).toLowerCase() === "failed" ? "Retry payment" : "Complete payment"}
              </Button>
            )}
            {payError?.orderId === getId(selectedOrder) && (
              <p role="alert" className="text-xs text-destructive">
                {payError.message}
              </p>
            )}
          </div>
        )}
      </DashboardDialog>

      {/* Create / Edit Review Dialog */}
      <DashboardDialog
        open={reviewModalOpen}
        onOpenChange={setReviewModalOpen}
        title={editingReview ? "Edit Review" : "Write a Review"}
        description="Submit verified feedback to the backend."
      >
        <form onSubmit={handleSaveReview} className="space-y-4">
          {reviewFormError && (
            <div className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {reviewFormError}
            </div>
          )}
          {editingReview ? (
            <p className="text-sm">
              <span className="text-muted-foreground">Product: </span>
              <span className="font-medium">
                {String((editingReview.product as RecordItem | undefined)?.title ?? "Product")}
              </span>
            </p>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="rev-prod">Purchased product</Label>
              <select
                id="rev-prod"
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                value={reviewTarget}
                onChange={(e) => setReviewTarget(e.target.value)}
                required
              >
                {reviewablePurchases.length === 0 && <option value="">No purchases left to review</option>}
                {reviewablePurchases.map((p) => (
                  <option key={p.key} value={`${p.orderId}:${p.productId}`}>
                    {p.title} — order #{orderRef(p.orderNumber)}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-muted-foreground">Only paid purchases can be reviewed (verified buyer).</p>
            </div>
          )}
          <div className="space-y-2">
            <Label id="rev-rating-label">Rating</Label>
            <div className="flex gap-1" role="radiogroup" aria-labelledby="rev-rating-label">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={Number(reviewRating) === n}
                  aria-label={`${n} star${n === 1 ? "" : "s"}`}
                  onClick={() => setReviewRating(String(n))}
                  className="rounded-md p-1 text-amber-500 transition hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <Star className={`h-6 w-6 ${n <= Number(reviewRating) ? "fill-current" : "opacity-40"}`} />
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="rev-title">Headline</Label>
            <Input
              id="rev-title"
              placeholder="Great code quality"
              value={reviewTitle}
              maxLength={120}
              onChange={(e) => setReviewTitle(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rev-comment">Review Comment</Label>
            <textarea
              id="rev-comment"
              rows={4}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="Share what you liked about this product..."
              value={reviewComment}
              maxLength={2000}
              onChange={(e) => setReviewComment(e.target.value)}
              required
            />
            <p className="text-right text-[11px] text-muted-foreground">
              {reviewComment.trim().length}/2000 · at least {MIN_REVIEW_COMMENT}
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReviewModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={reviewSaving || (!editingReview && !reviewTarget)}>
              {reviewSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingReview ? "Save Changes" : "Submit Review"}
            </Button>
          </div>
        </form>
      </DashboardDialog>

      {/* Delete Review Dialog */}
      <DashboardDialog
        open={Boolean(deletingReview)}
        onOpenChange={(open) => !open && !reviewDeleteBusy && setDeletingReview(null)}
        title="Delete review?"
        description="This permanently removes your review and updates the product rating."
      >
        <div className="space-y-4">
          {reviewDeleteError && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {reviewDeleteError}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={reviewDeleteBusy} onClick={() => setDeletingReview(null)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={reviewDeleteBusy} onClick={() => void handleDeleteReview()}>
              {reviewDeleteBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete review
            </Button>
          </div>
        </div>
      </DashboardDialog>
    </div>
  );
}

const BUYER_TITLES: Record<string, string> = {
  overview: "Buyer Dashboard",
  orders: "My Purchases",
  downloads: "Downloads",
  reviews: "My Reviews",
  profile: "Profile",
  notifications: "Notifications",
  settings: "Settings",
};

/** Order numbers show in full; a raw 24-hex database id is shortened to its last 8. */
function orderRef(value: unknown): string {
  const ref = String(value ?? "");
  return /^[a-f0-9]{24}$/i.test(ref) ? ref.slice(-8) : ref;
}
