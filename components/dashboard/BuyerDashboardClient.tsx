"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Download,
  Eye,
  KeyRound,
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
import { DashboardTabs, type TabItem } from "@/components/dashboard/DashboardTabs";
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
  apiGetFirst,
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
import { useToast } from "@/providers/ToastProvider";

interface BuyerDashboardClientProps {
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

function orderTotal(order: RecordItem): unknown {
  return order.total ?? order.totalAmount ?? order.amount ?? order.price;
}

function orderItems(order: RecordItem): RecordItem[] {
  return Array.isArray(order.items) ? (order.items as RecordItem[]) : [];
}

export function BuyerDashboardClient({ initialUser }: BuyerDashboardClientProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = React.useState("orders");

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
  const [reviewProductId, setReviewProductId] = React.useState("");
  const [reviewRating, setReviewRating] = React.useState("5");
  const [reviewTitle, setReviewTitle] = React.useState("");
  const [reviewComment, setReviewComment] = React.useState("");
  const [reviewSaving, setReviewSaving] = React.useState(false);
  const [reviewFormError, setReviewFormError] = React.useState<string | null>(null);

  // Profile
  const [profileName, setProfileName] = React.useState(initialUser.name);
  const [profileEmail, setProfileEmail] = React.useState(initialUser.email);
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
      const res = await apiGetFirst<unknown>(["/reviews/my", "/reviews"]);
      setReviews(extractArray(res.data));
    } catch (err) {
      setReviewsError(err instanceof Error ? err.message : "Failed to load reviews.");
    } finally {
      setReviewsLoading(false);
    }
  }, []);

  const loadProfile = React.useCallback(async () => {
    try {
      const res = await apiRequest<RecordItem>("/auth/me");
      const u = (res.data?.user as RecordItem | undefined) ?? res.data;
      if (u?.name) setProfileName(String(u.name));
      if (u?.email) setProfileEmail(String(u.email));
    } catch {
      // Keep initial server session values if /auth/me is minimal
    }
  }, []);

  React.useEffect(() => {
    void loadOrders();
    void loadDownloads();
    void loadReviews();
    void loadProfile();
  }, [loadOrders, loadDownloads, loadReviews, loadProfile]);

  const totalSpent = orders.reduce((sum, o) => {
    // Only money actually paid: pending, failed, cancelled and refunded orders don't count.
    const status = String(o.status ?? "").toUpperCase();
    if (!["PAID", "COMPLETED", "SUCCEEDED", "FULFILLED", "PARTIALLY_REFUNDED"].includes(status)) return sum;
    return sum + Number(orderTotal(o) ?? 0);
  }, 0);

  const completedPurchases = orders.filter((o) =>
    ["COMPLETED", "PAID", "SUCCEEDED"].includes(String(o.status ?? "").toUpperCase())
  ).length;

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
    setOrderPayment(null);
    setPayError(null);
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

  const openNewReview = () => {
    setEditingReview(null);
    setReviewProductId("");
    setReviewRating("5");
    setReviewTitle("");
    setReviewComment("");
    setReviewFormError(null);
    setReviewModalOpen(true);
  };

  const openEditReview = (rev: RecordItem) => {
    setEditingReview(rev);
    setReviewProductId(
      String(rev.productId ?? (rev.product as RecordItem | undefined)?._id ?? "")
    );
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
    if (!editingReview && !reviewProductId.trim()) {
      setReviewFormError("Product ID is required.");
      return;
    }
    if (ratingNum < 1 || ratingNum > 5) {
      setReviewFormError("Rating must be between 1 and 5.");
      return;
    }
    if (reviewComment.trim().length < 5) {
      setReviewFormError("Please write at least 5 characters.");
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
        await apiRequest("/reviews", {
          method: "POST",
          body: JSON.stringify({
            productId: reviewProductId.trim(),
            rating: ratingNum,
            title: reviewTitle.trim(),
            comment: reviewComment.trim(),
          }),
        });
      }
      setReviewModalOpen(false);
      await loadReviews();
    } catch (err) {
      setReviewFormError(err instanceof Error ? err.message : "Failed to save review.");
    } finally {
      setReviewSaving(false);
    }
  };

  const handleDeleteReview = async (id: string) => {
    try {
      await apiRequest(`/reviews/${id}`, { method: "DELETE" });
      await loadReviews();
    } catch (err) {
      setReviewsError(err instanceof Error ? err.message : "Failed to delete review.");
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    if (profileName.trim().length < 2) {
      setProfileMsg({ type: "err", text: "Name must be at least 2 characters." });
      return;
    }
    setProfileSaving(true);
    try {
      const res = await authClient.updateUser({ name: profileName.trim() });
      if (res.error) {
        const msg = res.error.message || "Update failed.";
        setProfileMsg({ type: "err", text: msg });
        toast.error("Profile update failed", msg);
      } else {
        setProfileMsg({ type: "ok", text: "Profile updated successfully." });
        toast.success("Profile updated", "Your display name has been saved.");
      }
    } catch {
      setProfileMsg({ type: "err", text: "Could not update profile." });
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

  const tabs: TabItem[] = [
    { id: "orders", label: "Purchases & Orders", icon: ShoppingBag, badge: orders.length },
    {
      id: "downloads",
      label: "Downloads",
      icon: Download,
      badge: downloads.filter((d) => availabilityOf(d).state === "available").length,
    },
    { id: "reviews", label: "My Reviews", icon: MessageSquare, badge: reviews.length },
    { id: "profile", label: "Profile", icon: User },
  ];

  const orderColumns: ColumnDef<RecordItem>[] = [
    {
      key: "id",
      header: "Order",
      render: (row) => (
        <span className="font-mono text-xs font-medium">
          #{String(row.orderNumber ?? getId(row)).slice(-8)}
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
              {item.orderNumber && ` · #${item.orderNumber.slice(-8)}`}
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
        return <span className="font-medium">{String(prod?.title ?? row.productTitle ?? row.productId ?? "Product")}</span>;
      },
    },
    {
      key: "rating",
      header: "Rating",
      render: (row) => (
        <span className="inline-flex items-center gap-1 font-semibold text-amber-500">
          <Star className="h-3.5 w-3.5 fill-current" />
          {String(row.rating ?? 5)}
        </span>
      ),
    },
    {
      key: "comment",
      header: "Review",
      render: (row) => (
        <p className="max-w-xs truncate text-xs text-muted-foreground">
          {String(row.comment ?? row.body ?? row.title ?? "—")}
        </p>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={String(row.status ?? "VISIBLE")} />,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (row) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEditReview(row)} aria-label="Edit review">
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            onClick={() => handleDeleteReview(getId(row))}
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
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Buyer Dashboard
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your live purchases, signed downloads, product reviews, and account profile.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Orders"
          value={orders.length}
          subtitle="All-time orders"
          icon={ShoppingBag}
          loading={ordersLoading}
        />
        <StatCard
          title="Completed Purchases"
          value={completedPurchases}
          subtitle="Verified access"
          icon={CheckCircle2}
          tone="mint"
          loading={ordersLoading}
        />
        <StatCard
          title="Total Spent"
          value={formatMoney(totalSpent)}
          subtitle="Net completed spend"
          icon={Download}
          tone="navy"
          loading={ordersLoading}
        />
        <StatCard
          title="My Reviews"
          value={reviews.length}
          subtitle="Submitted feedback"
          icon={Star}
          loading={reviewsLoading}
        />
      </div>

      <DashboardTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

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
          emptyDescription="Share your experience with creators after purchasing an asset."
          actions={
            <Button size="sm" onClick={openNewReview}>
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
              <CardDescription>Update your display name across PixelMart.</CardDescription>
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
                  <Label htmlFor="buyer-email">Email</Label>
                  <Input id="buyer-email" value={profileEmail} disabled />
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
                Requires 8+ characters with uppercase, lowercase, number, and symbol.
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
            ? `Order #${String(selectedOrder.orderNumber ?? getId(selectedOrder)).slice(-8)}`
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
            {Number(orderPayment?.refundedAmount ?? 0) > 0 && (
              <div className="flex items-center justify-between px-1 text-xs">
                <span className="text-muted-foreground">Refunded</span>
                <span>
                  {formatMoney(orderPayment?.refundedAmount)}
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
          {!editingReview && (
            <div className="space-y-2">
              <Label htmlFor="rev-prod">Product ID</Label>
              <Input
                id="rev-prod"
                placeholder="Paste purchased product ID"
                value={reviewProductId}
                onChange={(e) => setReviewProductId(e.target.value)}
                required
              />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="rev-rating">Rating (1–5)</Label>
            <Input
              id="rev-rating"
              type="number"
              min={1}
              max={5}
              value={reviewRating}
              onChange={(e) => setReviewRating(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rev-title">Headline</Label>
            <Input
              id="rev-title"
              placeholder="Great code quality"
              value={reviewTitle}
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
              onChange={(e) => setReviewComment(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReviewModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={reviewSaving}>
              {reviewSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingReview ? "Save Changes" : "Submit Review"}
            </Button>
          </div>
        </form>
      </DashboardDialog>
    </div>
  );
}
