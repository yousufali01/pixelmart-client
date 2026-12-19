"use client";

import * as React from "react";
import {
  AlertTriangle,
  BarChart3,
  Coins,
  Loader2,
  MessageSquare,
  Package,
  Pencil,
  Plus,
  Receipt,
  ShoppingBag,
  Star,
  Trash2,
  UploadCloud,
} from "lucide-react";

import { DashboardDialog } from "@/components/dashboard/DashboardDialog";
import { SellerProductForm, type CategoryOption } from "@/components/dashboard/SellerProductForm";
import { DashboardTabs, type TabItem } from "@/components/dashboard/DashboardTabs";
import { DataTable, type ColumnDef } from "@/components/dashboard/DataTable";
import { RevenueChart, type ChartPoint } from "@/components/dashboard/RevenueChart";
import { StatCard } from "@/components/dashboard/StatCard";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  apiRequest,
  extractArray,
  formatDate,
  formatMoney,
  getId,
} from "@/lib/dashboard-api";
import { moderationReason } from "@/lib/moderation";
import { useToast } from "@/providers/ToastProvider";

type RecordItem = Record<string, unknown>;

/** Used only if GET /categories fails; same slugs as the backend seed. */
const FALLBACK_CATEGORIES: CategoryOption[] = [
  { slug: "ui-kits", name: "UI Kits" },
  { slug: "design-systems", name: "Design Systems" },
  { slug: "code-templates", name: "Code Templates" },
  { slug: "nextjs-saas", name: "Next.js SaaS" },
  { slug: "3d-icons", name: "3D & Icons" },
  { slug: "illustrations", name: "Illustrations" },
];

function productStatus(row: RecordItem): string {
  const status = String(row.approvalStatus ?? row.status ?? "").toUpperCase();
  return status === "PENDING" ? "PENDING_REVIEW" : status;
}

/** Order statuses that count as a sale (GET /seller/orders → order.status). */
const SOLD_ORDER_STATUSES = ["PAID", "FULFILLED", "PARTIALLY_REFUNDED"];

/** The seller's own share of an order: GET /seller/orders returns `sellerGross` for their items only. */
function sellerGross(order: RecordItem): number {
  return Number(order.sellerGross ?? order.total ?? 0);
}

export function SellerDashboardClient({ sellerName }: { sellerName: string }) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = React.useState("overview");

  // Products
  const [products, setProducts] = React.useState<RecordItem[]>([]);
  const [productsLoading, setProductsLoading] = React.useState(true);
  const [productsError, setProductsError] = React.useState<string | null>(null);

  // Orders / Sales / Earnings / Transactions
  const [orders, setOrders] = React.useState<RecordItem[]>([]);
  const [ordersLoading, setOrdersLoading] = React.useState(true);
  const [ordersError, setOrdersError] = React.useState<string | null>(null);

  // Reviews
  const [reviews, setReviews] = React.useState<RecordItem[]>([]);
  const [reviewsLoading, setReviewsLoading] = React.useState(true);
  const [reviewsError, setReviewsError] = React.useState<string | null>(null);

  // Product Form Dialog
  const [productModalOpen, setProductModalOpen] = React.useState(false);
  const [editingProduct, setEditingProduct] = React.useState<RecordItem | null>(null);
  const [formKey, setFormKey] = React.useState(0);
  const [formBusy, setFormBusy] = React.useState(false);
  const [categories, setCategories] = React.useState<CategoryOption[]>([]);

  // Delete confirmation
  const [deletingProduct, setDeletingProduct] = React.useState<RecordItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const loadProducts = React.useCallback(async () => {
    setProductsLoading(true);
    setProductsError(null);
    try {
      const res = await apiRequest<unknown>("/seller/products");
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
      const res = await apiRequest<unknown>("/seller/orders");
      setOrders(extractArray(res.data));
    } catch (err) {
      setOrdersError(err instanceof Error ? err.message : "Failed to load seller orders.");
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const loadReviews = React.useCallback(async () => {
    setReviewsLoading(true);
    setReviewsError(null);
    try {
      const res = await apiRequest<unknown>("/seller/reviews");
      setReviews(extractArray(res.data));
    } catch (err) {
      setReviewsError(err instanceof Error ? err.message : "Failed to load seller reviews.");
    } finally {
      setReviewsLoading(false);
    }
  }, []);

  const loadCategories = React.useCallback(async () => {
    try {
      const res = await apiRequest<unknown>("/categories");
      const list = extractArray<RecordItem>(res.data)
        .map((c) => ({ slug: String(c.slug ?? ""), name: String(c.name ?? c.slug ?? "") }))
        .filter((c) => c.slug);
      setCategories(list.length > 0 ? list : FALLBACK_CATEGORIES);
    } catch {
      setCategories(FALLBACK_CATEGORIES);
    }
  }, []);

  React.useEffect(() => {
    void loadProducts();
    void loadOrders();
    void loadReviews();
    void loadCategories();
  }, [loadProducts, loadOrders, loadReviews, loadCategories]);

  const completedOrders = React.useMemo(
    () =>
      orders.filter((o) =>
        SOLD_ORDER_STATUSES.includes(String(o.status ?? "").toUpperCase())
      ),
    [orders]
  );

  const grossRevenue = completedOrders.reduce(
    (sum, o) => sum + sellerGross(o),
    0
  );
  const netEarnings = completedOrders.reduce((sum, o) => {
    const gross = sellerGross(o);
    const sellerShare = o.sellerNet != null ? Number(o.sellerNet) : gross * 0.9;
    return sum + sellerShare;
  }, 0);

  const approvedCount = products.filter((p) => productStatus(p) === "APPROVED").length;
  const pendingCount = products.filter((p) => productStatus(p) === "PENDING_REVIEW").length;
  const rejectedProducts = products.filter((p) => productStatus(p) === "REJECTED");

  const chartData: ChartPoint[] = React.useMemo(() => {
    const buckets = new Map<string, number>();
    for (const o of completedOrders) {
      const d = new Date(String(o.createdAt ?? ""));
      const label = Number.isNaN(d.getTime())
        ? "Recent"
        : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      const val = sellerGross(o);
      buckets.set(label, (buckets.get(label) ?? 0) + val);
    }
    return Array.from(buckets.entries())
      .slice(-8)
      .map(([label, value]) => ({ label, value }));
  }, [completedOrders]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormKey((k) => k + 1);
    setProductModalOpen(true);
  };

  const openEditModal = (prod: RecordItem) => {
    setEditingProduct(prod);
    setFormKey((k) => k + 1);
    setProductModalOpen(true);
  };

  const handleProductSaved = (saved: RecordItem) => {
    const status = String(saved.status ?? "pending_review").toLowerCase();
    toast.success(
      editingProduct ? "Product updated" : "Product submitted",
      status === "pending_review" ? "It is now waiting for admin approval." : "Your changes have been saved."
    );
    void loadProducts();
  };

  const handleDeleteProduct = async () => {
    if (!deletingProduct) return;
    setDeleting(true);
    try {
      await apiRequest(`/seller/products/${getId(deletingProduct)}`, {
        method: "DELETE",
      });
      setDeletingProduct(null);
      await loadProducts();
    } catch (err) {
      setProductsError(err instanceof Error ? err.message : "Failed to delete product.");
      setDeletingProduct(null);
    } finally {
      setDeleting(false);
    }
  };

  const tabs: TabItem[] = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "products", label: "Products & Upload", icon: Package, badge: products.length },
    { id: "orders", label: "Orders & Sales", icon: ShoppingBag, badge: orders.length },
    { id: "earnings", label: "Earnings & Transactions", icon: Coins },
    { id: "reviews", label: "Reviews", icon: MessageSquare, badge: reviews.length },
  ];

  const productColumns: ColumnDef<RecordItem>[] = [
    {
      key: "title",
      header: "Product",
      render: (row) => (
        <div>
          <p className="font-medium">{String(row.title ?? "Untitled")}</p>
          <p className="text-xs text-muted-foreground">
            {typeof row.category === "string"
              ? row.category
              : String((row.category as RecordItem | undefined)?.name ?? "Digital Asset")}
          </p>
        </div>
      ),
    },
    {
      key: "price",
      header: "Price",
      render: (row) => <span className="font-semibold">{formatMoney(row.price)}</span>,
    },
    {
      key: "sales",
      header: "Sales",
      render: (row) => <span>{String(row.sales ?? row.salesCount ?? 0)}</span>,
    },
    {
      key: "approval",
      header: "Approval Status",
      render: (row) => (
        <div className="space-y-1">
          <StatusBadge status={productStatus(row) || "PENDING_REVIEW"} />
          {["REJECTED", "ARCHIVED"].includes(productStatus(row)) && moderationReason(row) && (
            <p
              className={`line-clamp-3 max-w-[240px] text-[11px] ${
                productStatus(row) === "REJECTED" ? "text-destructive" : "text-muted-foreground"
              }`}
              title={moderationReason(row)}
            >
              <span className="font-semibold">
                {productStatus(row) === "REJECTED" ? "Reason: " : "Admin note: "}
              </span>
              {moderationReason(row)}
            </p>
          )}
        </div>
      ),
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
      header: "Actions",
      className: "text-right",
      render: (row) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEditModal(row)} aria-label="Edit product">
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            onClick={() => setDeletingProduct(row)}
            aria-label="Delete product"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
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
        const prod = row.product as RecordItem | undefined;
        return <span className="font-medium">{String(prod?.title ?? row.productTitle ?? "Asset")}</span>;
      },
    },
    {
      key: "buyer",
      header: "Buyer",
      render: (row) => {
        const buyer = row.buyer as RecordItem | undefined;
        return (
          <span className="text-xs text-muted-foreground">
            {String(buyer?.email ?? buyer?.name ?? row.buyerEmail ?? "Customer")}
          </span>
        );
      },
    },
    {
      key: "amount",
      header: "Gross",
      render: (row) => (
        <span className="font-semibold">
          {formatMoney(sellerGross(row))}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={String(row.status ?? "PENDING")} />,
    },
    {
      key: "date",
      header: "Date",
      render: (row) => (
        <span className="text-xs text-muted-foreground">{formatDate(row.createdAt)}</span>
      ),
    },
  ];

  const transactionColumns: ColumnDef<RecordItem>[] = [
    {
      key: "ref",
      header: "Transaction",
      render: (row) => (
        <span className="font-mono text-xs">
          TXN-{getId(row).slice(-8).toUpperCase()}
        </span>
      ),
    },
    {
      key: "gross",
      header: "Gross Sale",
      render: (row) => formatMoney(sellerGross(row)),
    },
    {
      key: "commission",
      header: "Platform Fee (10%)",
      render: (row) => {
        const gross = sellerGross(row);
        const fee = row.platformFee != null ? Number(row.platformFee) : gross * 0.1;
        return <span className="text-muted-foreground">{formatMoney(fee)}</span>;
      },
    },
    {
      key: "net",
      header: "Your Net (90%)",
      render: (row) => {
        const gross = sellerGross(row);
        const net = row.sellerNet != null ? Number(row.sellerNet) : gross * 0.9;
        return <span className="font-semibold text-mint">{formatMoney(net)}</span>;
      },
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={String(row.status ?? "PENDING")} />,
    },
    {
      key: "date",
      header: "Date",
      render: (row) => (
        <span className="text-xs text-muted-foreground">{formatDate(row.createdAt)}</span>
      ),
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
      key: "reviewer",
      header: "Buyer",
      render: (row) => {
        const user = row.user as RecordItem | undefined;
        return (
          <span className="text-xs text-muted-foreground">
            {String(user?.name ?? row.author ?? "Verified Buyer")}
          </span>
        );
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
      header: "Comment",
      render: (row) => (
        <p className="max-w-sm truncate text-xs text-muted-foreground">
          {String(row.comment ?? row.body ?? "—")}
        </p>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={String(row.status ?? "VISIBLE")} />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Seller Studio
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Welcome, {sellerName}. Manage your products, approvals, live orders, and 90% earnings.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          New Product
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Gross Sales"
          value={formatMoney(grossRevenue)}
          subtitle={`${completedOrders.length} completed orders`}
          icon={ShoppingBag}
          loading={ordersLoading}
        />
        <StatCard
          title="Net Earnings (90%)"
          value={formatMoney(netEarnings)}
          subtitle="After 10% platform fee"
          icon={Coins}
          tone="mint"
          loading={ordersLoading}
        />
        <StatCard
          title="Approved Products"
          value={approvedCount}
          subtitle={`${pendingCount} pending review`}
          icon={Package}
          tone="navy"
          loading={productsLoading}
        />
        <StatCard
          title="Customer Reviews"
          value={reviews.length}
          subtitle="Live product feedback"
          icon={Star}
          loading={reviewsLoading}
        />
      </div>

      <DashboardTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === "overview" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <RevenueChart
              title="Sales Revenue Trend"
              description="Gross sales volume from completed orders"
              data={chartData}
              loading={ordersLoading}
            />
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Receipt className="h-4 w-4 text-primary" />
                Approval Pipeline
              </CardTitle>
              <CardDescription>Live listing status breakdown</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-xl bg-muted/50 px-4 py-2.5">
                <span>Approved</span>
                <StatusBadge status="APPROVED" />
              </div>
              <div className="flex items-center justify-between rounded-xl bg-muted/50 px-4 py-2.5">
                <span>Pending Review ({pendingCount})</span>
                <StatusBadge status="PENDING" />
              </div>
              <Button variant="outline" className="w-full" onClick={() => setActiveTab("products")}>
                Manage All Products
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "products" && rejectedProducts.length > 0 && (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm"
        >
          <p className="flex items-center gap-2 font-semibold text-destructive">
            <AlertTriangle className="h-4 w-4" aria-hidden />
            {rejectedProducts.length === 1
              ? "1 product was rejected by an admin"
              : `${rejectedProducts.length} products were rejected by an admin`}
          </p>
          <ul className="mt-3 space-y-2">
            {rejectedProducts.map((row, idx) => (
              <li
                key={getId(row) || idx}
                className="flex flex-col gap-2 rounded-xl bg-background/80 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-medium">{String(row.title ?? "Untitled")}</p>
                  <p className="text-xs text-muted-foreground">
                    {moderationReason(row) || "No reason was provided."}
                  </p>
                </div>
                <Button size="sm" variant="outline" className="shrink-0" onClick={() => openEditModal(row)}>
                  <Pencil className="h-3.5 w-3.5" />
                  Edit & resubmit
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {activeTab === "products" && (
        <DataTable
          title="Products & Approval Status"
          description="Create, edit, upload files, and track admin review status."
          columns={productColumns}
          data={products}
          rowKey={(row, idx) => getId(row) || String(idx)}
          loading={productsLoading}
          error={productsError}
          onRetry={loadProducts}
          emptyTitle="No products listed yet"
          emptyDescription="Upload your first UI kit, template, or asset to submit it for review."
          actions={
            <Button size="sm" onClick={openCreateModal}>
              <UploadCloud className="h-3.5 w-3.5" />
              Upload Product
            </Button>
          }
        />
      )}

      {activeTab === "orders" && (
        <DataTable
          title="Orders & Sales"
          description="Live customer orders for your digital products."
          columns={orderColumns}
          data={orders}
          rowKey={(row, idx) => getId(row) || String(idx)}
          loading={ordersLoading}
          error={ordersError}
          onRetry={loadOrders}
          emptyTitle="No sales orders yet"
          emptyDescription="Orders placed by buyers for your products will appear here."
        />
      )}

      {activeTab === "earnings" && (
        <DataTable
          title="Earnings & Transactions"
          description="90% creator revenue share breakdown per completed sale."
          columns={transactionColumns}
          data={completedOrders}
          rowKey={(row, idx) => getId(row) || String(idx)}
          loading={ordersLoading}
          error={ordersError}
          onRetry={loadOrders}
          emptyTitle="No transactions yet"
          emptyDescription="Completed sales and payout calculations appear here."
        />
      )}

      {activeTab === "reviews" && (
        <DataTable
          title="Product Reviews"
          description="Verified buyer reviews across your catalog."
          columns={reviewColumns}
          data={reviews}
          rowKey={(row, idx) => getId(row) || String(idx)}
          loading={reviewsLoading}
          error={reviewsError}
          onRetry={loadReviews}
          emptyTitle="No reviews yet"
          emptyDescription="Customer ratings and comments on your products will appear here."
        />
      )}

      {/* Create / Edit Product Modal */}
      <DashboardDialog
        open={productModalOpen}
        onOpenChange={(open) => {
          // Keep the dialog open while files are uploading.
          if (!open && formBusy) return;
          setProductModalOpen(open);
        }}
        title={editingProduct ? "Edit Product" : "Upload New Product"}
        description="Upload images and files securely, then submit your product for admin review."
        className="max-w-xl"
      >
        <SellerProductForm
          key={formKey}
          product={editingProduct}
          categories={categories}
          onCancel={() => setProductModalOpen(false)}
          onSaved={handleProductSaved}
          onBusyChange={setFormBusy}
        />
      </DashboardDialog>

      {/* Delete Confirmation Dialog */}
      <DashboardDialog
        open={Boolean(deletingProduct)}
        onOpenChange={(open) => !open && setDeletingProduct(null)}
        title="Delete Product"
        description="This action permanently removes the product from your store."
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Are you sure you want to delete{" "}
            <strong className="text-foreground">
              {String(deletingProduct?.title ?? "this product")}
            </strong>
            ?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeletingProduct(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteProduct} disabled={deleting}>
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete
            </Button>
          </div>
        </div>
      </DashboardDialog>
    </div>
  );
}
