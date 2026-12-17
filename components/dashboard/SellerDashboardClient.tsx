"use client";

import * as React from "react";
import {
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
  apiRequest,
  extractArray,
  formatDate,
  formatMoney,
  getId,
} from "@/lib/dashboard-api";
import { useToast } from "@/providers/ToastProvider";

type RecordItem = Record<string, unknown>;

const CATEGORY_OPTIONS = [
  "ui-kits",
  "design-systems",
  "code-templates",
  "nextjs-saas",
  "3d-icons",
  "illustrations",
];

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
  const [title, setTitle] = React.useState("");
  const [subtitle, setSubtitle] = React.useState("");
  const [category, setCategory] = React.useState("ui-kits");
  const [price, setPrice] = React.useState("49");
  const [description, setDescription] = React.useState("");
  const [tags, setTags] = React.useState("");
  const [fileUrl, setFileUrl] = React.useState("");
  const [previewUrl, setPreviewUrl] = React.useState("");
  const [assetFile, setAssetFile] = React.useState<File | null>(null);
  const [formSaving, setFormSaving] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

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

  React.useEffect(() => {
    void loadProducts();
    void loadOrders();
    void loadReviews();
  }, [loadProducts, loadOrders, loadReviews]);

  const completedOrders = React.useMemo(
    () =>
      orders.filter((o) =>
        ["COMPLETED", "PAID", "SUCCEEDED"].includes(String(o.status ?? "").toUpperCase())
      ),
    [orders]
  );

  const grossRevenue = completedOrders.reduce(
    (sum, o) => sum + Number(o.totalAmount ?? o.amount ?? o.price ?? 0),
    0
  );
  const netEarnings = completedOrders.reduce((sum, o) => {
    const gross = Number(o.totalAmount ?? o.amount ?? o.price ?? 0);
    const sellerShare = o.sellerEarning != null ? Number(o.sellerEarning) : gross * 0.9;
    return sum + sellerShare;
  }, 0);

  const approvedCount = products.filter(
    (p) => String(p.approvalStatus ?? p.status ?? "").toUpperCase() === "APPROVED"
  ).length;
  const pendingCount = products.filter(
    (p) => String(p.approvalStatus ?? p.status ?? "").toUpperCase() === "PENDING"
  ).length;

  const chartData: ChartPoint[] = React.useMemo(() => {
    const buckets = new Map<string, number>();
    for (const o of completedOrders) {
      const d = new Date(String(o.createdAt ?? ""));
      const label = Number.isNaN(d.getTime())
        ? "Recent"
        : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      const val = Number(o.totalAmount ?? o.amount ?? o.price ?? 0);
      buckets.set(label, (buckets.get(label) ?? 0) + val);
    }
    return Array.from(buckets.entries())
      .slice(-8)
      .map(([label, value]) => ({ label, value }));
  }, [completedOrders]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setTitle("");
    setSubtitle("");
    setCategory("ui-kits");
    setPrice("49");
    setDescription("");
    setTags("");
    setFileUrl("");
    setPreviewUrl("");
    setAssetFile(null);
    setFormError(null);
    setProductModalOpen(true);
  };

  const openEditModal = (prod: RecordItem) => {
    setEditingProduct(prod);
    setTitle(String(prod.title ?? ""));
    setSubtitle(String(prod.subtitle ?? prod.shortDescription ?? ""));
    setCategory(
      typeof prod.category === "string"
        ? prod.category
        : String((prod.category as RecordItem | undefined)?.slug ?? "ui-kits")
    );
    setPrice(String(prod.price ?? 0));
    setDescription(
      Array.isArray(prod.description)
        ? prod.description.join("\n")
        : String(prod.description ?? "")
    );
    setTags(Array.isArray(prod.tags) ? prod.tags.join(", ") : String(prod.tags ?? ""));
    setFileUrl(String(prod.fileUrl ?? prod.downloadUrl ?? ""));
    setPreviewUrl(String(prod.previewUrl ?? prod.thumbnail ?? ""));
    setAssetFile(null);
    setFormError(null);
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (title.trim().length < 3) {
      setFormError("Product title must be at least 3 characters.");
      return;
    }
    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      setFormError("Price must be a valid non-negative number.");
      return;
    }

    setFormSaving(true);
    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        subtitle: subtitle.trim(),
        category,
        price: numericPrice,
        description: description.trim(),
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        ...(fileUrl.trim() ? { fileUrl: fileUrl.trim() } : {}),
        ...(previewUrl.trim() ? { previewUrl: previewUrl.trim() } : {}),
      };

      let body: BodyInit = JSON.stringify(payload);
      if (assetFile) {
        const fd = new FormData();
        Object.entries(payload).forEach(([k, v]) => {
          fd.append(k, Array.isArray(v) ? JSON.stringify(v) : String(v));
        });
        fd.append("file", assetFile);
        body = fd;
      }

      if (editingProduct) {
        await apiRequest(`/seller/products/${getId(editingProduct)}`, {
          method: "PATCH",
          body,
        });
        toast.success("Product updated", "Your changes have been saved.");
      } else {
        await apiRequest("/seller/products", {
          method: "POST",
          body,
        });
        toast.success("Product submitted", "Your product is now in review.");
      }

      setProductModalOpen(false);
      await loadProducts();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save product.");
    } finally {
      setFormSaving(false);
    }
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
          <StatusBadge status={String(row.approvalStatus ?? row.status ?? "PENDING")} />
          {Boolean(row.rejectionReason || row.moderationNote) && (
            <p className="max-w-[180px] truncate text-[11px] text-destructive">
              {String(row.rejectionReason ?? row.moderationNote)}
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
          {formatMoney(row.totalAmount ?? row.amount ?? row.price)}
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
      render: (row) => formatMoney(row.totalAmount ?? row.amount ?? row.price),
    },
    {
      key: "commission",
      header: "Platform Fee (10%)",
      render: (row) => {
        const gross = Number(row.totalAmount ?? row.amount ?? row.price ?? 0);
        const fee = row.platformFee != null ? Number(row.platformFee) : gross * 0.1;
        return <span className="text-muted-foreground">{formatMoney(fee)}</span>;
      },
    },
    {
      key: "net",
      header: "Your Net (90%)",
      render: (row) => {
        const gross = Number(row.totalAmount ?? row.amount ?? row.price ?? 0);
        const net = row.sellerEarning != null ? Number(row.sellerEarning) : gross * 0.9;
        return <span className="font-semibold text-mint">{formatMoney(net)}</span>;
      },
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={String(row.status ?? "COMPLETED")} />,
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
        onOpenChange={setProductModalOpen}
        title={editingProduct ? "Edit Product" : "Upload New Product"}
        description="Submit product details and asset files to the backend."
        className="max-w-xl"
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          {formError && (
            <div className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="prod-title">Product Title</Label>
              <Input
                id="prod-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nova UI Kit Pro"
                required
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="prod-subtitle">Subtitle</Label>
              <Input
                id="prod-subtitle"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Modern SaaS component library for Figma & React"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="prod-cat">Category</Label>
              <select
                id="prod-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="flex h-10 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="prod-price">Price (USD)</Label>
              <Input
                id="prod-price"
                type="number"
                min={0}
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="prod-desc">Description</Label>
            <textarea
              id="prod-desc"
              rows={3}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what's included, tech stack, and license..."
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="prod-preview">Preview Image URL</Label>
              <Input
                id="prod-preview"
                type="url"
                value={previewUrl}
                onChange={(e) => setPreviewUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="prod-file-url">Asset File URL (or upload below)</Label>
              <Input
                id="prod-file-url"
                type="url"
                value={fileUrl}
                onChange={(e) => setFileUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="prod-upload">Upload Deliverable (.zip / archive)</Label>
            <Input
              id="prod-upload"
              type="file"
              onChange={(e) => setAssetFile(e.target.files?.[0] ?? null)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="prod-tags">Tags (comma-separated)</Label>
            <Input
              id="prod-tags"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="nextjs, tailwind, dashboard"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setProductModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={formSaving}>
              {formSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingProduct ? "Update Product" : "Submit Product"}
            </Button>
          </div>
        </form>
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
