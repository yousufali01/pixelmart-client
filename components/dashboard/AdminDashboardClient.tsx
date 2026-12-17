"use client";

import * as React from "react";
import {
  Ban,
  BarChart3,
  Check,
  CheckSquare,
  CreditCard,
  Loader2,
  MessageSquareWarning,
  Percent,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trash2,
  Users,
  X,
} from "lucide-react";

import { DashboardDialog } from "@/components/dashboard/DashboardDialog";
import { DashboardTabs, type TabItem } from "@/components/dashboard/DashboardTabs";
import { DataTable, type ColumnDef } from "@/components/dashboard/DataTable";
import { RevenueChart, type ChartPoint } from "@/components/dashboard/RevenueChart";
import { StatCard } from "@/components/dashboard/StatCard";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  apiGetFirst,
  apiRequest,
  extractArray,
  formatDate,
  formatMoney,
  getId,
} from "@/lib/dashboard-api";
import { useToast } from "@/providers/ToastProvider";

type RecordItem = Record<string, unknown>;

export function AdminDashboardClient({ adminName }: { adminName: string }) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = React.useState("overview");

  // Overview
  const [overview, setOverview] = React.useState<RecordItem | null>(null);
  const [overviewLoading, setOverviewLoading] = React.useState(true);

  // Users
  const [users, setUsers] = React.useState<RecordItem[]>([]);
  const [usersLoading, setUsersLoading] = React.useState(true);
  const [usersError, setUsersError] = React.useState<string | null>(null);

  // Seller Applications
  const [applications, setApplications] = React.useState<RecordItem[]>([]);
  const [appsLoading, setAppsLoading] = React.useState(true);
  const [appsError, setAppsError] = React.useState<string | null>(null);

  // Product Approvals
  const [products, setProducts] = React.useState<RecordItem[]>([]);
  const [productsLoading, setProductsLoading] = React.useState(true);
  const [productsError, setProductsError] = React.useState<string | null>(null);

  // Orders
  const [orders, setOrders] = React.useState<RecordItem[]>([]);
  const [ordersLoading, setOrdersLoading] = React.useState(true);
  const [ordersError, setOrdersError] = React.useState<string | null>(null);

  // Payments
  const [payments, setPayments] = React.useState<RecordItem[]>([]);
  const [paymentsLoading, setPaymentsLoading] = React.useState(true);
  const [paymentsError, setPaymentsError] = React.useState<string | null>(null);

  // Commission
  const [commissionRate, setCommissionRate] = React.useState("10");
  const [commissionLoading, setCommissionLoading] = React.useState(true);
  const [commissionSaving, setCommissionSaving] = React.useState(false);
  const [commissionMsg, setCommissionMsg] = React.useState<string | null>(null);

  // Reviews Moderation
  const [reviews, setReviews] = React.useState<RecordItem[]>([]);
  const [reviewsLoading, setReviewsLoading] = React.useState(true);
  const [reviewsError, setReviewsError] = React.useState<string | null>(null);

  // Reject product modal
  const [rejectTarget, setRejectTarget] = React.useState<RecordItem | null>(null);
  const [rejectReason, setRejectReason] = React.useState("");
  const [actionBusyId, setActionBusyId] = React.useState<string | null>(null);

  const loadOverview = React.useCallback(async () => {
    setOverviewLoading(true);
    try {
      const res = await apiGetFirst<RecordItem>(["/admin/stats", "/dashboard/admin", "/admin/overview"]);
      setOverview(res.data);
    } catch {
      setOverview(null);
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  const loadUsers = React.useCallback(async () => {
    setUsersLoading(true);
    setUsersError(null);
    try {
      const res = await apiRequest<unknown>("/admin/users");
      setUsers(extractArray(res.data));
    } catch (err) {
      setUsersError(err instanceof Error ? err.message : "Failed to load users.");
    } finally {
      setUsersLoading(false);
    }
  }, []);

  const loadApplications = React.useCallback(async () => {
    setAppsLoading(true);
    setAppsError(null);
    try {
      const res = await apiGetFirst<unknown>(["/seller-applications", "/admin/seller-applications"]);
      setApplications(extractArray(res.data));
    } catch (err) {
      setAppsError(err instanceof Error ? err.message : "Failed to load seller applications.");
    } finally {
      setAppsLoading(false);
    }
  }, []);

  const loadProducts = React.useCallback(async () => {
    setProductsLoading(true);
    setProductsError(null);
    try {
      const res = await apiRequest<unknown>("/admin/products");
      setProducts(extractArray(res.data));
    } catch (err) {
      setProductsError(err instanceof Error ? err.message : "Failed to load products.");
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const loadOrders = React.useCallback(async () => {
    setOrdersLoading(true);
    setOrdersError(null);
    try {
      const res = await apiRequest<unknown>("/admin/orders");
      setOrders(extractArray(res.data));
    } catch (err) {
      setOrdersError(err instanceof Error ? err.message : "Failed to load orders.");
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const loadPayments = React.useCallback(async () => {
    setPaymentsLoading(true);
    setPaymentsError(null);
    try {
      const res = await apiRequest<unknown>("/admin/payments");
      setPayments(extractArray(res.data));
    } catch (err) {
      setPaymentsError(err instanceof Error ? err.message : "Failed to load payments.");
    } finally {
      setPaymentsLoading(false);
    }
  }, []);

  const loadCommission = React.useCallback(async () => {
    setCommissionLoading(true);
    try {
      const res = await apiGetFirst<RecordItem>(["/admin/commission", "/admin/settings"]);
      const rate =
        res.data?.commissionRate ??
        res.data?.platformFeePercent ??
        res.data?.rate ??
        10;
      setCommissionRate(String(rate));
    } catch {
      // Keep default 10 if endpoint returns empty
    } finally {
      setCommissionLoading(false);
    }
  }, []);

  const loadReviews = React.useCallback(async () => {
    setReviewsLoading(true);
    setReviewsError(null);
    try {
      const res = await apiRequest<unknown>("/admin/reviews");
      setReviews(extractArray(res.data));
    } catch (err) {
      setReviewsError(err instanceof Error ? err.message : "Failed to load reviews.");
    } finally {
      setReviewsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadOverview();
    void loadUsers();
    void loadApplications();
    void loadProducts();
    void loadOrders();
    void loadPayments();
    void loadCommission();
    void loadReviews();
  }, [
    loadOverview,
    loadUsers,
    loadApplications,
    loadProducts,
    loadOrders,
    loadPayments,
    loadCommission,
    loadReviews,
  ]);

  const handleUserAction = async (userId: string, payload: Record<string, unknown>) => {
    setActionBusyId(userId);
    try {
      await apiRequest(`/admin/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      await loadUsers();
    } catch (err) {
      setUsersError(err instanceof Error ? err.message : "Failed to update user.");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleApplicationDecision = async (appId: string, status: "APPROVED" | "REJECTED") => {
    setActionBusyId(appId);
    try {
      const action = status === "APPROVED" ? "approve" : "reject";
      await apiRequest(`/seller-applications/${appId}/${action}`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      await loadApplications();
    } catch (err) {
      setAppsError(err instanceof Error ? err.message : "Failed to update application.");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleProductDecision = async (
    productId: string,
    status: "APPROVED" | "REJECTED",
    reason?: string
  ) => {
    setActionBusyId(productId);
    try {
      const action = status === "APPROVED" ? "approve" : "reject";
      await apiRequest(`/admin/products/${productId}/${action}`, {
        method: "POST",
        body: JSON.stringify(reason ? { reason } : {}),
      });
      setRejectTarget(null);
      setRejectReason("");
      await loadProducts();
    } catch (err) {
      setProductsError(err instanceof Error ? err.message : "Failed to moderate product.");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSaveCommission = async (e: React.FormEvent) => {
    e.preventDefault();
    setCommissionMsg(null);
    const num = Number(commissionRate);
    if (Number.isNaN(num) || num < 0 || num > 50) {
      setCommissionMsg("Commission rate must be between 0% and 50%.");
      return;
    }
    setCommissionSaving(true);
    try {
      await apiRequest("/admin/commission", {
        method: "PATCH",
        body: JSON.stringify({ commissionRate: num, platformFeePercent: num }),
      });
      setCommissionMsg("Platform commission updated.");
      toast.success("Commission updated", `Platform fee set to ${num}%.`);
    } catch (err) {
      setCommissionMsg(err instanceof Error ? err.message : "Failed to update commission.");
    } finally {
      setCommissionSaving(false);
    }
  };

  const handleReviewModeration = async (reviewId: string, status: "VISIBLE" | "HIDDEN") => {
    setActionBusyId(reviewId);
    try {
      if (status === "HIDDEN") {
        await apiRequest(`/admin/reviews/${reviewId}/hide`, {
          method: "POST",
          body: JSON.stringify({}),
        });
      } else {
        await apiRequest(`/admin/reviews/${reviewId}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "published" }),
        });
      }
      await loadReviews();
    } catch (err) {
      setReviewsError(err instanceof Error ? err.message : "Failed to moderate review.");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    setActionBusyId(reviewId);
    try {
      await apiRequest(`/admin/reviews/${reviewId}`, { method: "DELETE" });
      await loadReviews();
    } catch (err) {
      setReviewsError(err instanceof Error ? err.message : "Failed to delete review.");
    } finally {
      setActionBusyId(null);
    }
  };

  const gmv =
    overview?.totalRevenue ??
    overview?.gmv ??
    orders.reduce((sum, o) => sum + Number(o.totalAmount ?? o.amount ?? 0), 0);
  const totalUsers = overview?.totalUsers ?? users.length;
  const totalProducts = overview?.totalProducts ?? products.length;
  const totalOrders = overview?.totalOrders ?? orders.length;

  const chartData: ChartPoint[] = React.useMemo(() => {
    const buckets = new Map<string, number>();
    for (const o of orders) {
      const d = new Date(String(o.createdAt ?? ""));
      const label = Number.isNaN(d.getTime())
        ? "Recent"
        : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      const val = Number(o.totalAmount ?? o.amount ?? 0);
      buckets.set(label, (buckets.get(label) ?? 0) + val);
    }
    return Array.from(buckets.entries())
      .slice(-8)
      .map(([label, value]) => ({ label, value }));
  }, [orders]);

  const tabs: TabItem[] = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "users", label: "Users", icon: Users, badge: users.length },
    { id: "sellers", label: "Seller Apps", icon: Store, badge: applications.length },
    { id: "products", label: "Product Approvals", icon: CheckSquare, badge: products.length },
    { id: "orders", label: "Orders", icon: ShoppingBag, badge: orders.length },
    { id: "payments", label: "Payments", icon: CreditCard, badge: payments.length },
    { id: "commission", label: "Commission", icon: Percent },
    { id: "reviews", label: "Review Moderation", icon: MessageSquareWarning, badge: reviews.length },
  ];

  const userColumns: ColumnDef<RecordItem>[] = [
    {
      key: "name",
      header: "User",
      render: (row) => (
        <div>
          <p className="font-medium">{String(row.name ?? "Unnamed")}</p>
          <p className="text-xs text-muted-foreground">{String(row.email ?? "")}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (row) => <StatusBadge status={String(row.role ?? "BUYER")} />,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <StatusBadge status={row.banned ? "BANNED" : String(row.status ?? "ACTIVE")} />
      ),
    },
    {
      key: "joined",
      header: "Joined",
      render: (row) => (
        <span className="text-xs text-muted-foreground">{formatDate(row.createdAt)}</span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (row) => {
        const id = getId(row);
        const isBanned = Boolean(row.banned) || String(row.status ?? "").toUpperCase() === "BANNED";
        return (
          <Button
            size="sm"
            variant={isBanned ? "outline" : "destructive"}
            disabled={actionBusyId === id}
            onClick={() => handleUserAction(id, { banned: !isBanned, status: isBanned ? "ACTIVE" : "BANNED" })}
          >
            <Ban className="h-3.5 w-3.5" />
            {isBanned ? "Unban" : "Ban"}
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
        const u = row.user as RecordItem | undefined;
        return (
          <div>
            <p className="font-medium">{String(row.storeName ?? u?.name ?? "Creator Store")}</p>
            <p className="text-xs text-muted-foreground">{String(u?.email ?? row.email ?? "")}</p>
          </div>
        );
      },
    },
    {
      key: "category",
      header: "Focus",
      render: (row) => <span className="text-xs">{String(row.category ?? row.specialty ?? "—")}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={String(row.status ?? "PENDING")} />,
    },
    {
      key: "date",
      header: "Applied",
      render: (row) => (
        <span className="text-xs text-muted-foreground">{formatDate(row.createdAt)}</span>
      ),
    },
    {
      key: "actions",
      header: "Decision",
      className: "text-right",
      render: (row) => {
        const id = getId(row);
        return (
          <div className="flex justify-end gap-1.5">
            <Button
              size="sm"
              variant="outline"
              disabled={actionBusyId === id}
              onClick={() => handleApplicationDecision(id, "APPROVED")}
            >
              <Check className="h-3.5 w-3.5 text-mint" />
              Approve
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              disabled={actionBusyId === id}
              onClick={() => handleApplicationDecision(id, "REJECTED")}
            >
              <X className="h-3.5 w-3.5" />
              Reject
            </Button>
          </div>
        );
      },
    },
  ];

  const productColumns: ColumnDef<RecordItem>[] = [
    {
      key: "title",
      header: "Product",
      render: (row) => {
        const seller = row.seller as RecordItem | undefined;
        return (
          <div>
            <p className="font-medium">{String(row.title ?? "Untitled")}</p>
            <p className="text-xs text-muted-foreground">
              {String(seller?.name ?? row.creator ?? "Seller")}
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
      render: (row) => (
        <StatusBadge status={String(row.approvalStatus ?? row.status ?? "PENDING")} />
      ),
    },
    {
      key: "actions",
      header: "Moderation",
      className: "text-right",
      render: (row) => {
        const id = getId(row);
        return (
          <div className="flex justify-end gap-1.5">
            <Button
              size="sm"
              variant="outline"
              disabled={actionBusyId === id}
              onClick={() => handleProductDecision(id, "APPROVED")}
            >
              <Check className="h-3.5 w-3.5 text-mint" />
              Approve
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              disabled={actionBusyId === id}
              onClick={() => {
                setRejectTarget(row);
                setRejectReason("");
              }}
            >
              <X className="h-3.5 w-3.5" />
              Reject
            </Button>
          </div>
        );
      },
    },
  ];

  const orderColumns: ColumnDef<RecordItem>[] = [
    {
      key: "id",
      header: "Order",
      render: (row) => (
        <span className="font-mono text-xs">#{String(row.orderNumber ?? getId(row)).slice(-8)}</span>
      ),
    },
    {
      key: "buyer",
      header: "Buyer",
      render: (row) => {
        const b = row.buyer as RecordItem | undefined;
        return <span className="text-xs">{String(b?.email ?? b?.name ?? row.buyerEmail ?? "Buyer")}</span>;
      },
    },
    {
      key: "amount",
      header: "Amount",
      render: (row) => <span className="font-semibold">{formatMoney(row.totalAmount ?? row.amount)}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={String(row.status ?? "PENDING")} />,
    },
    {
      key: "date",
      header: "Date",
      render: (row) => <span className="text-xs text-muted-foreground">{formatDate(row.createdAt)}</span>,
    },
  ];

  const paymentColumns: ColumnDef<RecordItem>[] = [
    {
      key: "id",
      header: "Payment",
      render: (row) => (
        <span className="font-mono text-xs">
          {String(row.paymentIntentId ?? row.transactionId ?? getId(row)).slice(-12)}
        </span>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      render: (row) => <span className="font-semibold">{formatMoney(row.amount ?? row.totalAmount)}</span>,
    },
    {
      key: "provider",
      header: "Provider",
      render: (row) => <span className="text-xs uppercase">{String(row.provider ?? row.method ?? "STRIPE")}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={String(row.status ?? "PAID")} />,
    },
    {
      key: "date",
      header: "Date",
      render: (row) => <span className="text-xs text-muted-foreground">{formatDate(row.createdAt)}</span>,
    },
  ];

  const reviewColumns: ColumnDef<RecordItem>[] = [
    {
      key: "product",
      header: "Product",
      render: (row) => {
        const prod = row.product as RecordItem | undefined;
        return <span className="font-medium">{String(prod?.title ?? row.productTitle ?? "Product")}</span>;
      },
    },
    {
      key: "comment",
      header: "Comment",
      render: (row) => (
        <p className="max-w-xs truncate text-xs text-muted-foreground">
          {String(row.comment ?? row.body ?? "—")}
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
      header: "Moderate",
      className: "text-right",
      render: (row) => {
        const id = getId(row);
        const hidden = String(row.status ?? "").toUpperCase() === "HIDDEN";
        return (
          <div className="flex justify-end gap-1.5">
            <Button
              size="sm"
              variant="outline"
              disabled={actionBusyId === id}
              onClick={() => handleReviewModeration(id, hidden ? "VISIBLE" : "HIDDEN")}
            >
              {hidden ? "Restore" : "Hide"}
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              disabled={actionBusyId === id}
              onClick={() => handleDeleteReview(id)}
              aria-label="Delete review"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Admin Console
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Signed in as {adminName}. Platform-wide moderation, approvals, payments, and commission
          controls.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Platform GMV"
          value={formatMoney(gmv)}
          subtitle="Live order volume"
          icon={CreditCard}
          tone="mint"
          loading={overviewLoading && ordersLoading}
        />
        <StatCard
          title="Total Users"
          value={String(totalUsers)}
          subtitle="Buyers, sellers & admins"
          icon={Users}
          loading={overviewLoading && usersLoading}
        />
        <StatCard
          title="Total Products"
          value={String(totalProducts)}
          subtitle="Submitted listings"
          icon={CheckSquare}
          tone="navy"
          loading={overviewLoading && productsLoading}
        />
        <StatCard
          title="Total Orders"
          value={String(totalOrders)}
          subtitle="Tracked transactions"
          icon={ShoppingBag}
          loading={overviewLoading && ordersLoading}
        />
      </div>

      <DashboardTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === "overview" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <RevenueChart
              title="Platform Revenue Activity"
              description="Live order volume across PixelMart"
              data={chartData}
              loading={ordersLoading}
            />
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Moderation Queues
              </CardTitle>
              <CardDescription>Items awaiting admin review</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <button
                type="button"
                onClick={() => setActiveTab("sellers")}
                className="flex w-full items-center justify-between rounded-xl bg-muted/50 px-4 py-2.5 text-left hover:bg-muted"
              >
                <span>Seller Applications</span>
                <span className="font-semibold">{applications.length}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("products")}
                className="flex w-full items-center justify-between rounded-xl bg-muted/50 px-4 py-2.5 text-left hover:bg-muted"
              >
                <span>Product Submissions</span>
                <span className="font-semibold">{products.length}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("reviews")}
                className="flex w-full items-center justify-between rounded-xl bg-muted/50 px-4 py-2.5 text-left hover:bg-muted"
              >
                <span>Reviews Queue</span>
                <span className="font-semibold">{reviews.length}</span>
              </button>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "users" && (
        <DataTable
          title="Users & Roles"
          description="View registered accounts and manage platform access."
          columns={userColumns}
          data={users}
          rowKey={(row, idx) => getId(row) || String(idx)}
          loading={usersLoading}
          error={usersError}
          onRetry={loadUsers}
          emptyTitle="No users returned"
        />
      )}

      {activeTab === "sellers" && (
        <DataTable
          title="Seller Applications"
          description="Approve or reject creator store applications."
          columns={appColumns}
          data={applications}
          rowKey={(row, idx) => getId(row) || String(idx)}
          loading={appsLoading}
          error={appsError}
          onRetry={loadApplications}
          emptyTitle="No seller applications"
        />
      )}

      {activeTab === "products" && (
        <DataTable
          title="Product Approvals"
          description="Review submitted digital products before they go live."
          columns={productColumns}
          data={products}
          rowKey={(row, idx) => getId(row) || String(idx)}
          loading={productsLoading}
          error={productsError}
          onRetry={loadProducts}
          emptyTitle="No products in queue"
        />
      )}

      {activeTab === "orders" && (
        <DataTable
          title="Platform Orders"
          description="All marketplace orders from the backend."
          columns={orderColumns}
          data={orders}
          rowKey={(row, idx) => getId(row) || String(idx)}
          loading={ordersLoading}
          error={ordersError}
          onRetry={loadOrders}
          emptyTitle="No orders found"
        />
      )}

      {activeTab === "payments" && (
        <DataTable
          title="Payments"
          description="Live Stripe & payment records."
          columns={paymentColumns}
          data={payments}
          rowKey={(row, idx) => getId(row) || String(idx)}
          loading={paymentsLoading}
          error={paymentsError}
          onRetry={loadPayments}
          emptyTitle="No payment records yet"
        />
      )}

      {activeTab === "commission" && (
        <Card className="max-w-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Percent className="h-4 w-4 text-primary" />
              Platform Commission
            </CardTitle>
            <CardDescription>
              Configure the marketplace fee percentage (sellers keep the remainder).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveCommission} className="space-y-4">
              {commissionMsg && (
                <div className="rounded-xl bg-primary/10 px-3.5 py-2.5 text-xs font-medium text-primary">
                  {commissionMsg}
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="comm-rate">Commission Percentage (%)</Label>
                <Input
                  id="comm-rate"
                  type="number"
                  min={0}
                  max={50}
                  step="0.5"
                  value={commissionRate}
                  disabled={commissionLoading}
                  onChange={(e) => setCommissionRate(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={commissionSaving || commissionLoading}>
                {commissionSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Commission Rate
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {activeTab === "reviews" && (
        <DataTable
          title="Review Moderation"
          description="Hide, restore, or remove flagged product reviews."
          columns={reviewColumns}
          data={reviews}
          rowKey={(row, idx) => getId(row) || String(idx)}
          loading={reviewsLoading}
          error={reviewsError}
          onRetry={loadReviews}
          emptyTitle="No reviews to moderate"
        />
      )}

      {/* Reject Product Modal */}
      <DashboardDialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => !open && setRejectTarget(null)}
        title="Reject Product Submission"
        description={
          rejectTarget ? `Provide a moderation note for "${String(rejectTarget.title ?? "")}".` : undefined
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="reject-reason">Reason / Feedback</Label>
            <textarea
              id="reject-reason"
              rows={3}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="e.g. Missing license file or broken preview archive"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={!rejectTarget || actionBusyId === getId(rejectTarget)}
              onClick={() =>
                rejectTarget && handleProductDecision(getId(rejectTarget), "REJECTED", rejectReason)
              }
            >
              Confirm Rejection
            </Button>
          </div>
        </div>
      </DashboardDialog>
    </div>
  );
}
