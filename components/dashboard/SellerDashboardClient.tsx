"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Percent,
  XCircle,
  BarChart3,
  Coins,
  Loader2,
  MessageSquare,
  Package,
  Pencil,
  Plus,
  Receipt,
  Reply,
  ShoppingBag,
  Star,
  Store,
  Trash2,
  TrendingUp,
  UploadCloud,
} from "lucide-react";

import { DashboardDialog } from "@/components/dashboard/DashboardDialog";
import { SellerProductForm, type CategoryOption } from "@/components/dashboard/SellerProductForm";
import { SELLER_SECTIONS, useDashboardTab } from "@/lib/dashboard-sections";
import { DataTable, type ColumnDef } from "@/components/dashboard/DataTable";
import { AccountSettings } from "@/components/dashboard/AccountSettings";
import { BarList, TrendChart, lastMonthTrend } from "@/components/dashboard/Charts";
import { NotificationsPanel } from "@/components/dashboard/Notifications";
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
import { moderationReason, PRODUCT_STATUS_LABELS } from "@/lib/moderation";
import {
  fetchAllPages,
  lowerStatus,
  monthsFromOrders,
  monthsFromServer,
  normalizeStatus,
  PLATFORM_FEE_RATE,
  SELLER_PRODUCT_STATUSES,
  SOLD_ORDER_STATUSES,
  type MonthPoint,
} from "@/lib/seller-dashboard";
import { useToast } from "@/providers/ToastProvider";

type RecordItem = Record<string, unknown>;

/** Used only if GET /categories fails; same slugs as the backend seed. */

const selectClass =
  "h-9 rounded-xl border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

/**
 * GET /seller/orders returns the seller's own share. `netGross` / `netPlatformFee` /
 * `netSellerEarnings` are refund-adjusted; `sellerGross` / `platformFee` / `sellerNet` are pre-refund.
 */
const orderGross = (o: RecordItem) => Number(o.netGross ?? o.sellerGross ?? 0);
const orderFee = (o: RecordItem) => Number(o.netPlatformFee ?? o.platformFee ?? orderGross(o) * PLATFORM_FEE_RATE);
const orderNet = (o: RecordItem) =>
  Number(o.netSellerEarnings ?? o.sellerNet ?? orderGross(o) * (1 - PLATFORM_FEE_RATE));
const orderItems = (o: RecordItem) => (Array.isArray(o.items) ? (o.items as RecordItem[]) : []);
const isRouteMissing = (err: unknown) =>
  err instanceof ApiError && err.status === 404 && /route not found/i.test(err.message);

const URL_RE = /^https?:\/\/\S+$/i;

interface ShopForm {
  shopName: string;
  bio: string;
  website: string;
  logoUrl: string;
  bannerUrl: string;
  links: string;
}

const emptyShop: ShopForm = { shopName: "", bio: "", website: "", logoUrl: "", bannerUrl: "", links: "" };

function shopFromProfile(p: RecordItem | null | undefined): ShopForm {
  if (!p) return emptyShop;
  return {
    shopName: String(p.shopName ?? ""),
    bio: String(p.bio ?? ""),
    website: String(p.website ?? ""),
    logoUrl: String(p.logoUrl ?? ""),
    bannerUrl: String(p.bannerUrl ?? ""),
    links: Array.isArray(p.links) ? (p.links as unknown[]).map(String).join("\n") : "",
  };
}

export function SellerDashboardClient({
  sellerName,
  initialTab,
  openAddProduct = false,
}: {
  sellerName: string;
  /** Tab opened by a section route such as /dashboard/seller/earnings. */
  initialTab?: string;
  /** /dashboard/seller/products/add opens the Add Product form on load. */
  openAddProduct?: boolean;
}) {
  const { toast } = useToast();
  const router = useRouter();
  const [activeTab, setActiveTab] = useDashboardTab("/dashboard/seller", SELLER_SECTIONS, "overview", initialTab);
  /** "Product Status" is the products view with the approval pipeline on top. */
  const view = activeTab === "status" ? "products" : activeTab;

  // Aggregated stats (GET /dashboard/seller)
  const [stats, setStats] = React.useState<RecordItem | null>(null);
  const [statsLoading, setStatsLoading] = React.useState(true);

  // Products
  const [products, setProducts] = React.useState<RecordItem[]>([]);
  const [productsLoading, setProductsLoading] = React.useState(true);
  const [productsError, setProductsError] = React.useState<string | null>(null);
  const [productFilter, setProductFilter] = React.useState<string>("all");

  // Orders / Sales
  const [orders, setOrders] = React.useState<RecordItem[]>([]);
  const [ordersLoading, setOrdersLoading] = React.useState(true);
  const [ordersError, setOrdersError] = React.useState<string | null>(null);

  // Reviews
  const [reviews, setReviews] = React.useState<RecordItem[]>([]);
  const [reviewsLoading, setReviewsLoading] = React.useState(true);
  const [reviewsError, setReviewsError] = React.useState<string | null>(null);
  const [reviewsPublicOnly, setReviewsPublicOnly] = React.useState(false);
  const [reviewProduct, setReviewProduct] = React.useState("all");
  const [reviewRating, setReviewRating] = React.useState("all");
  const [replyingTo, setReplyingTo] = React.useState<RecordItem | null>(null);
  const [replyText, setReplyText] = React.useState("");
  const [replyBusy, setReplyBusy] = React.useState(false);
  const [replyError, setReplyError] = React.useState<string | null>(null);

  // Product modal
  const [productModalOpen, setProductModalOpen] = React.useState(false);
  const [categoriesError, setCategoriesError] = React.useState<string | null>(null);
  const [editingProduct, setEditingProduct] = React.useState<RecordItem | null>(null);
  const [formKey, setFormKey] = React.useState(0);
  const [formBusy, setFormBusy] = React.useState(false);
  const [categories, setCategories] = React.useState<CategoryOption[]>([]);

  // Delete product
  const [deletingProduct, setDeletingProduct] = React.useState<RecordItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  // Profile
  const [accountName, setAccountName] = React.useState(sellerName);
  const [accountImage, setAccountImage] = React.useState("");
  const [accountEmail, setAccountEmail] = React.useState("");
  const [accountBusy, setAccountBusy] = React.useState(false);
  const [accountMsg, setAccountMsg] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [shop, setShop] = React.useState<ShopForm>(emptyShop);
  const [shopMeta, setShopMeta] = React.useState<RecordItem | null>(null);
  const [shopEditable, setShopEditable] = React.useState(false);
  const [shopBusy, setShopBusy] = React.useState(false);
  const [shopMsg, setShopMsg] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadStats = React.useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await apiRequest<RecordItem>("/dashboard/seller?days=30");
      setStats(res.data ?? null);
    } catch {
      // Cards fall back to totals computed from the seller's own lists.
      setStats(null);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadProducts = React.useCallback(async () => {
    setProductsLoading(true);
    setProductsError(null);
    try {
      setProducts(await fetchAllPages("/seller/products"));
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
      setOrders(await fetchAllPages("/seller/orders"));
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
      setReviews(await fetchAllPages("/seller/reviews"));
      setReviewsPublicOnly(false);
    } catch (err) {
      if (!isRouteMissing(err)) {
        setReviewsError(err instanceof Error ? err.message : "Failed to load seller reviews.");
        setReviewsLoading(false);
        return;
      }
      // Older backend without GET /seller/reviews: read the public reviews of
      // the seller's own approved products instead (published reviews only).
      try {
        const own = (await fetchAllPages("/seller/products?status=approved")).slice(0, 50);
        const lists = await Promise.all(
          own.map(async (p) => {
            const rows = await fetchAllPages(`/products/${encodeURIComponent(getId(p))}/reviews`, 5).catch(() => []);
            return rows.map((r) => ({
              ...r,
              product: r.product ?? { id: getId(p), title: p.title, slug: p.slug },
            }));
          })
        );
        setReviews(lists.flat());
        setReviewsPublicOnly(true);
      } catch (inner) {
        setReviewsError(inner instanceof Error ? inner.message : "Failed to load seller reviews.");
      }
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
      setCategories(list);
      setCategoriesError(list.length > 0 ? null : "No active categories are available. Ask an admin to add one.");
    } catch {
      setCategories([]);
      setCategoriesError("Categories couldn't be loaded. Close this form and try again.");
    }
  }, []);

  const loadProfile = React.useCallback(async () => {
    try {
      const res = await apiRequest<RecordItem>("/auth/me");
      const u = res.data ?? {};
      setAccountName(String(u.name ?? sellerName));
      setAccountEmail(String(u.email ?? ""));
      setAccountImage(u.image ? String(u.image) : "");
      const profile = (u.sellerProfile as RecordItem | null) ?? null;
      setShop(shopFromProfile(profile));
      setShopMeta(profile);
    } catch {
      // Keep the session name.
    }
    // Shop details are editable only if the backend offers GET/PATCH /seller/profile.
    try {
      const res = await apiRequest<RecordItem>("/seller/profile");
      const profile = ((res.data?.sellerProfile as RecordItem | undefined) ?? res.data) || null;
      setShop(shopFromProfile(profile));
      setShopMeta(profile);
      setShopEditable(true);
    } catch {
      setShopEditable(false);
    }
  }, [sellerName]);

  React.useEffect(() => {
    void loadStats();
    void loadProducts();
    void loadOrders();
    void loadReviews();
    void loadCategories();
    void loadProfile();
  }, [loadStats, loadProducts, loadOrders, loadReviews, loadCategories, loadProfile]);

  /* ------------------------------------------------------------ derived */

  const soldOrders = React.useMemo(
    () => orders.filter((o) => SOLD_ORDER_STATUSES.includes(lowerStatus(o.status))),
    [orders]
  );

  const revenue = (stats?.revenue as RecordItem | undefined) ?? null;
  const grossRevenue = revenue ? Number(revenue.gross ?? 0) : soldOrders.reduce((s, o) => s + orderGross(o), 0);
  const platformFees = revenue ? Number(revenue.platformFee ?? 0) : soldOrders.reduce((s, o) => s + orderFee(o), 0);
  const netEarnings = revenue ? Number(revenue.netEarnings ?? 0) : soldOrders.reduce((s, o) => s + orderNet(o), 0);
  const unitsSold =
    stats?.unitsSold != null
      ? Number(stats.unitsSold)
      : soldOrders.reduce((s, o) => s + orderItems(o).reduce((n, i) => n + Number(i.quantity ?? 1), 0), 0);
  const salesOrders = stats?.ordersCount != null ? Number(stats.ordersCount) : soldOrders.length;

  const statusCounts = React.useMemo(() => {
    const fromServer = (stats?.products as RecordItem | undefined)?.byStatus as Record<string, number> | undefined;
    const counts: Record<string, number> = Object.fromEntries(SELLER_PRODUCT_STATUSES.map((s) => [s, 0]));
    if (fromServer) {
      for (const s of SELLER_PRODUCT_STATUSES) counts[s] = Number(fromServer[s] ?? 0);
    } else {
      for (const p of products) {
        const s = normalizeStatus(p.status);
        if (s in counts) counts[s] += 1;
      }
    }
    return counts;
  }, [stats, products]);
  const totalProducts =
    (stats?.products as RecordItem | undefined)?.total != null
      ? Number((stats?.products as RecordItem).total)
      : products.length;

  const reviewStats = (stats?.reviews as RecordItem | undefined) ?? null;
  const reviewsTotal = reviewStats ? Number(reviewStats.total ?? 0) : reviews.length;
  const avgRating = reviewStats
    ? Number(reviewStats.avgRating ?? 0)
    : reviews.length
      ? reviews.reduce((s, r) => s + Number(r.rating ?? 0), 0) / reviews.length
      : 0;

  const rejectedProducts = products.filter((p) => normalizeStatus(p.status) === "rejected");

  const months: MonthPoint[] = React.useMemo(
    () => monthsFromServer(stats?.monthlyHistory) ?? monthsFromOrders(orders, 12),
    [stats, orders]
  );
  const monthsLoading = statsLoading || (!Array.isArray(stats?.monthlyHistory) && ordersLoading);
  const hasMonthlyActivity = months.some((m) => m.gross > 0 || m.netEarnings > 0);
  // 12 consecutive months: the month name alone is unique and fits under each bar.
  const shortMonth = (m: MonthPoint) => m.label.split(" ")[0];
  const chartMonths = hasMonthlyActivity
    ? months.map((m) => ({
        label: shortMonth(m),
        fullLabel: m.label,
        gross: m.gross,
        netEarnings: m.netEarnings,
        unitsSold: m.unitsSold,
      }))
    : [];

  /** Best sellers: aggregated by the backend, or the seller's products by recorded sales. */
  const bestSellers = React.useMemo(() => {
    if (Array.isArray(stats?.topProducts)) {
      return (stats.topProducts as RecordItem[]).map((p) => ({
        id: String(p.productId ?? p.id ?? ""),
        title: String(p.title ?? "Product"),
        slug: String(p.slug ?? ""),
        unitsSold: Number(p.unitsSold ?? 0),
        gross: Number(p.gross ?? 0),
        net: Number(p.netEarnings ?? 0),
      }));
    }
    return products
      .map((p) => {
        const s = (p.stats as RecordItem | undefined) ?? {};
        const gross = Number(s.revenue ?? 0);
        return {
          id: getId(p),
          title: String(p.title ?? "Product"),
          slug: String(p.slug ?? ""),
          unitsSold: Number(s.salesCount ?? 0),
          gross,
          net: gross * (1 - PLATFORM_FEE_RATE),
        };
      })
      .filter((p) => p.unitsSold > 0)
      .sort((a, b) => b.unitsSold - a.unitsSold || b.gross - a.gross)
      .slice(0, 5);
  }, [stats, products]);

  const ratingsByProduct = React.useMemo(() => {
    const groups = new Map<string, { label: string; sum: number; count: number; slug: string }>();
    for (const r of reviews) {
      const prod = r.product as RecordItem | undefined;
      const id = String(r.productId ?? prod?.id ?? prod?._id ?? "");
      if (!id) continue;
      const g = groups.get(id) ?? { label: String(prod?.title ?? "Product"), sum: 0, count: 0, slug: String(prod?.slug ?? "") };
      g.sum += Number(r.rating ?? 0);
      g.count += 1;
      groups.set(id, g);
    }
    return [...groups.entries()]
      .map(([id, g]) => ({
        key: id,
        label: g.label,
        value: Math.round((g.sum / g.count) * 10) / 10,
        meta: `${g.count} review${g.count === 1 ? "" : "s"}`,
        href: g.slug ? `/product/${g.slug}` : undefined,
      }))
      .sort((a, b) => b.value - a.value);
  }, [reviews]);

  const visibleProducts = React.useMemo(
    () => (productFilter === "all" ? products : products.filter((p) => normalizeStatus(p.status) === productFilter)),
    [products, productFilter]
  );

  const reviewProductOptions = React.useMemo(() => {
    const seen = new Map<string, string>();
    for (const r of reviews) {
      const prod = r.product as RecordItem | undefined;
      const id = String(r.productId ?? prod?.id ?? "");
      if (id && !seen.has(id)) seen.set(id, String(prod?.title ?? "Product"));
    }
    return [...seen.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [reviews]);

  const filteredReviews = React.useMemo(
    () =>
      reviews.filter((r) => {
        const prod = r.product as RecordItem | undefined;
        const id = String(r.productId ?? prod?.id ?? "");
        if (reviewProduct !== "all" && id !== reviewProduct) return false;
        if (reviewRating !== "all" && Number(r.rating) !== Number(reviewRating)) return false;
        return true;
      }),
    [reviews, reviewProduct, reviewRating]
  );
  // Ratings only count published reviews (hidden ones are excluded from the product rating).
  const filteredPublished = filteredReviews.filter((r) => lowerStatus(r.status ?? "published") === "published");
  const filteredAvg = filteredPublished.length
    ? filteredPublished.reduce((s, r) => s + Number(r.rating ?? 0), 0) / filteredPublished.length
    : 0;

  /* ------------------------------------------------------------ actions */

  const openCreateModal = () => {
    if (window.location.pathname !== "/dashboard/seller/products/add") {
      window.history.pushState(null, "", "/dashboard/seller/products/add");
    }
    setEditingProduct(null);
    setFormKey((k) => k + 1);
    setProductModalOpen(true);
  };

  const addOpenedRef = React.useRef(false);
  React.useEffect(() => {
    if (openAddProduct && !addOpenedRef.current) {
      addOpenedRef.current = true;
      openCreateModal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openAddProduct]);

  const openEditModal = (prod: RecordItem) => {
    setEditingProduct(prod);
    setFormKey((k) => k + 1);
    setProductModalOpen(true);
  };

  const handleProductSaved = (saved: RecordItem) => {
    const status = normalizeStatus(saved.status ?? "pending_review");
    toast.success(
      editingProduct ? "Product updated" : "Product submitted",
      status === "pending_review" ? "It is now waiting for admin approval." : "Your changes have been saved."
    );
    void loadProducts();
    void loadStats();
  };

  const handleDeleteProduct = async () => {
    if (!deletingProduct) return;
    setDeleting(true);
    try {
      await apiRequest(`/seller/products/${getId(deletingProduct)}`, {
        method: "DELETE",
      });
      setDeletingProduct(null);
      await Promise.all([loadProducts(), loadStats()]);
    } catch (err) {
      setProductsError(err instanceof Error ? err.message : "Failed to delete product.");
      setDeletingProduct(null);
    } finally {
      setDeleting(false);
    }
  };

  const openReply = (review: RecordItem) => {
    setReplyingTo(review);
    setReplyText(String((review.reply as RecordItem | null | undefined)?.text ?? ""));
    setReplyError(null);
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyingTo) return;
    const text = replyText.trim();
    if (text.length < 3 || text.length > 1500) {
      setReplyError("Reply must be between 3 and 1500 characters.");
      return;
    }
    setReplyBusy(true);
    setReplyError(null);
    try {
      await apiRequest(`/reviews/${encodeURIComponent(getId(replyingTo))}/reply`, {
        method: "POST",
        body: JSON.stringify({ text }),
      });
      setReplyingTo(null);
      toast.success("Reply posted", "Buyers will see your reply under the review.");
      await Promise.all([loadReviews(), loadStats()]);
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : "Failed to post reply.");
    } finally {
      setReplyBusy(false);
    }
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountMsg(null);
    const name = accountName.trim();
    const image = accountImage.trim();
    if (name.length < 2 || name.length > 80) {
      setAccountMsg({ type: "err", text: "Name must be between 2 and 80 characters." });
      return;
    }
    if (image && !URL_RE.test(image)) {
      setAccountMsg({ type: "err", text: "Avatar must be a full http(s) image URL, or left empty." });
      return;
    }
    setAccountBusy(true);
    try {
      const res = await apiRequest<RecordItem>("/auth/me", { method: "PATCH", body: JSON.stringify({ name, image }) });
      setAccountName(String(res.data?.name ?? name));
      setAccountImage(res.data?.image ? String(res.data.image) : "");
      setAccountMsg({ type: "ok", text: "Account updated." });
      toast.success("Account updated", "Your name and avatar have been saved.");
      authClient.$store.notify("$sessionSignal");
      router.refresh();
    } catch (err) {
      setAccountMsg({ type: "err", text: err instanceof Error ? err.message : "Could not update account." });
    } finally {
      setAccountBusy(false);
    }
  };

  const handleSaveShop = async (e: React.FormEvent) => {
    e.preventDefault();
    setShopMsg(null);
    const links = shop.links
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (shop.shopName.trim().length < 3 || shop.shopName.trim().length > 80) {
      setShopMsg({ type: "err", text: "Shop name must be between 3 and 80 characters." });
      return;
    }
    if (shop.bio.trim().length < 20 || shop.bio.trim().length > 2000) {
      setShopMsg({ type: "err", text: "Bio must be between 20 and 2000 characters." });
      return;
    }
    for (const [label, value] of [
      ["Website", shop.website],
      ["Logo URL", shop.logoUrl],
      ["Banner URL", shop.bannerUrl],
    ] as const) {
      if (value.trim() && !URL_RE.test(value.trim())) {
        setShopMsg({ type: "err", text: `${label} must be a full http(s) URL, or left empty.` });
        return;
      }
    }
    if (links.length > 10 || links.some((l) => !URL_RE.test(l))) {
      setShopMsg({ type: "err", text: "Add up to 10 portfolio links, one full http(s) URL per line." });
      return;
    }
    setShopBusy(true);
    try {
      const res = await apiRequest<RecordItem>("/seller/profile", {
        method: "PATCH",
        body: JSON.stringify({
          shopName: shop.shopName.trim(),
          bio: shop.bio.trim(),
          website: shop.website.trim(),
          logoUrl: shop.logoUrl.trim(),
          bannerUrl: shop.bannerUrl.trim(),
          links,
        }),
      });
      const profile = ((res.data?.sellerProfile as RecordItem | undefined) ?? res.data) || null;
      if (profile) {
        setShop(shopFromProfile(profile));
        setShopMeta(profile);
      }
      setShopMsg({ type: "ok", text: "Shop profile updated." });
      toast.success("Shop updated", "Your public shop details have been saved.");
    } catch (err) {
      setShopMsg({ type: "err", text: err instanceof Error ? err.message : "Could not update shop profile." });
    } finally {
      setShopBusy(false);
    }
  };

  /* ------------------------------------------------------------ tables */


  const productColumns: ColumnDef<RecordItem>[] = [
    {
      key: "title",
      header: "Product",
      render: (row) => (
        <div>
          {normalizeStatus(row.status) === "approved" && row.slug ? (
            <Link href={`/product/${String(row.slug)}`} className="font-medium hover:text-primary">
              {String(row.title ?? "Untitled")}
            </Link>
          ) : (
            <p className="font-medium">{String(row.title ?? "Untitled")}</p>
          )}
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
      render: (row) => {
        const sale = row.salePrice != null && Number(row.salePrice) < Number(row.price) ? Number(row.salePrice) : null;
        return sale != null ? (
          <span className="font-semibold">
            {formatMoney(sale)}{" "}
            <span className="text-xs font-normal text-muted-foreground line-through">{formatMoney(row.price)}</span>
          </span>
        ) : (
          <span className="font-semibold">{formatMoney(row.price)}</span>
        );
      },
    },
    {
      key: "sales",
      header: "Sales",
      render: (row) => <span>{String((row.stats as RecordItem | undefined)?.salesCount ?? 0)}</span>,
    },
    {
      key: "rating",
      header: "Rating",
      render: (row) => {
        const r = (row.rating as RecordItem | undefined) ?? {};
        return Number(r.count ?? 0) > 0 ? (
          <span className="inline-flex items-center gap-1 text-sm">
            <Star className="h-3.5 w-3.5 fill-current text-amber-500" />
            {Number(r.avg ?? 0).toFixed(1)}
            <span className="text-xs text-muted-foreground">({String(r.count)})</span>
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">No reviews</span>
        );
      },
    },
    {
      key: "approval",
      header: "Approval Status",
      render: (row) => {
        const status = normalizeStatus(row.status) || "pending_review";
        return (
          <div className="space-y-1">
            <StatusBadge status={status} />
            {["rejected", "archived"].includes(status) && moderationReason(row) && (
              <p
                className={`line-clamp-3 max-w-[240px] text-[11px] ${
                  status === "rejected" ? "text-destructive" : "text-muted-foreground"
                }`}
                title={moderationReason(row)}
              >
                <span className="font-semibold">{status === "rejected" ? "Reason: " : "Admin note: "}</span>
                {moderationReason(row)}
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
        <span className="font-mono text-xs font-medium">#{String(row.orderNumber ?? getId(row)).slice(-8)}</span>
      ),
    },
    {
      key: "product",
      header: "Your items",
      render: (row) => (
        <ul className="space-y-0.5">
          {orderItems(row).map((item, idx) => (
            <li key={String(item.id ?? idx)} className="text-sm">
              <span className="font-medium">{String(item.title ?? "Product")}</span>
              <span className="text-xs text-muted-foreground">
                {" "}
                × {String(item.quantity ?? 1)} · {formatMoney(item.lineTotal ?? item.unitPrice)}
              </span>
            </li>
          ))}
        </ul>
      ),
    },
    {
      key: "buyer",
      header: "Buyer",
      render: (row) => (
        <span className="text-xs text-muted-foreground">
          {String((row.buyer as RecordItem | undefined)?.name ?? "Verified buyer")}
        </span>
      ),
    },
    {
      key: "amount",
      header: "Gross",
      render: (row) => (
        <div>
          <span className="font-semibold">{formatMoney(orderGross(row))}</span>
          {Number(row.refundedShare ?? 0) > 0 && (
            <p className="text-[11px] text-destructive">−{formatMoney(row.refundedShare)} refunded</p>
          )}
        </div>
      ),
    },
    {
      key: "net",
      header: "Your Net",
      render: (row) => <span className="font-semibold text-mint">{formatMoney(orderNet(row))}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={lowerStatus(row.status) || "pending"} />,
    },
    {
      key: "date",
      header: "Date",
      render: (row) => (
        <span className="text-xs text-muted-foreground">{formatDate(row.paidAt ?? row.createdAt)}</span>
      ),
    },
  ];

  const transactionColumns: ColumnDef<RecordItem>[] = [
    {
      key: "ref",
      header: "Order",
      render: (row) => (
        <span className="font-mono text-xs">#{String(row.orderNumber ?? getId(row)).slice(-8)}</span>
      ),
    },
    { key: "gross", header: "Gross Sale", render: (row) => formatMoney(orderGross(row)) },
    {
      key: "commission",
      header: "Platform Fee (10%)",
      render: (row) => <span className="text-muted-foreground">{formatMoney(orderFee(row))}</span>,
    },
    {
      key: "net",
      header: "Your Net (90%)",
      render: (row) => <span className="font-semibold text-mint">{formatMoney(orderNet(row))}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={lowerStatus(row.status)} />,
    },
    {
      key: "date",
      header: "Paid",
      render: (row) => (
        <span className="text-xs text-muted-foreground">{formatDate(row.paidAt ?? row.createdAt)}</span>
      ),
    },
  ];

  const monthColumns: ColumnDef<MonthPoint>[] = [
    { key: "month", header: "Month", render: (m) => <span className="font-medium">{m.label}</span> },
    { key: "orders", header: "Orders", render: (m) => String(m.orders) },
    { key: "units", header: "Units", render: (m) => String(m.unitsSold) },
    { key: "gross", header: "Gross", render: (m) => formatMoney(m.gross) },
    {
      key: "fee",
      header: "Platform Fee",
      render: (m) => <span className="text-muted-foreground">{formatMoney(m.platformFee)}</span>,
    },
    {
      key: "net",
      header: "Net Earnings",
      render: (m) => <span className="font-semibold text-mint">{formatMoney(m.netEarnings)}</span>,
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
      key: "reviewer",
      header: "Buyer",
      render: (row) => (
        <span className="text-xs text-muted-foreground">
          {String((row.buyer as RecordItem | undefined)?.name ?? "Verified buyer")}
        </span>
      ),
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
          <div className="max-w-sm space-y-1">
            {Boolean(row.title) && <p className="truncate text-xs font-medium">{String(row.title)}</p>}
            <p className="line-clamp-2 text-xs text-muted-foreground">{String(row.comment ?? "—")}</p>
            {reply?.text ? (
              <p className="line-clamp-2 border-l-2 border-primary/40 pl-2 text-[11px] text-muted-foreground">
                <span className="font-medium text-foreground">Your reply:</span> {String(reply.text)}
              </p>
            ) : null}
            <p className="text-[11px] text-muted-foreground">{formatDate(row.createdAt)}</p>
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={lowerStatus(row.status) || "published"} />,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (row) => (
        <Button variant="ghost" size="sm" onClick={() => openReply(row)}>
          <Reply className="h-3.5 w-3.5" />
          {(row.reply as RecordItem | null | undefined)?.text ? "Edit reply" : "Reply"}
        </Button>
      ),
    },
  ];

  const msgBox = (msg: { type: "ok" | "err"; text: string } | null) =>
    msg && (
      <div
        role={msg.type === "err" ? "alert" : "status"}
        className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
          msg.type === "ok" ? "bg-mint/15 text-mint" : "bg-destructive/10 text-destructive"
        }`}
      >
        <AlertCircle className="h-4 w-4 shrink-0" />
        {msg.text}
      </div>
    );

  /* ------------------------------------------------------------ render */

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Seller workspace</p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
            {SELLER_TITLES[activeTab] ?? "Seller Dashboard"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {activeTab === "overview"
              ? `Welcome back, ${accountName}. Your store's verified sales and 90% earnings.`
              : "Manage your products, approvals, sales and earnings."}
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          New Product
        </Button>
      </div>

      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Total Products" value={totalProducts} subtitle={`${statusCounts.draft} drafts · ${statusCounts.archived} archived`} icon={Package} tone="navy" loading={statsLoading || productsLoading} />
            <StatCard title="Approved Products" value={statusCounts.approved} subtitle="Live in the marketplace" icon={CheckCircle2} tone="mint" loading={statsLoading || productsLoading} />
            <StatCard title="Pending Review" value={statusCounts.pending_review} subtitle="Awaiting admin approval" icon={Clock3} tone="amber" loading={statsLoading || productsLoading} />
            <StatCard title="Rejected Products" value={statusCounts.rejected} subtitle="Edit and resubmit to publish" icon={XCircle} tone="rose" loading={statsLoading || productsLoading} />
            <StatCard title="Total Sales" value={unitsSold} subtitle={`${salesOrders} verified order${salesOrders === 1 ? "" : "s"}`} icon={ShoppingBag} loading={statsLoading || ordersLoading} />
            <StatCard title="Gross Sales" value={formatMoney(grossRevenue)} subtitle="Stripe-verified, net of refunds" icon={Receipt} tone="sky" loading={statsLoading || ordersLoading} trend={lastMonthTrend(months.map((m) => m.gross))} trendLabel="last month vs prior" />
            <StatCard title="Platform Commission" value={formatMoney(platformFees)} subtitle={`${Math.round(PLATFORM_FEE_RATE * 100)}% PixelMart fee`} icon={Percent} tone="navy" loading={statsLoading || ordersLoading} />
            <StatCard title="Estimated Net Earnings" value={formatMoney(netEarnings)} subtitle={`Your ${Math.round((1 - PLATFORM_FEE_RATE) * 100)}% share`} icon={Coins} tone="mint" loading={statsLoading || ordersLoading} trend={lastMonthTrend(months.map((m) => m.netEarnings))} trendLabel="last month vs prior" />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <TrendChart
              className="xl:col-span-2"
              title="Monthly Sales & Earnings"
              description="Gross sales and your net earnings, last 12 months"
              data={chartMonths}
              series={[
                { key: "gross", label: "Gross sales" },
                { key: "netEarnings", label: "Net earnings" },
              ]}
              kind="area"
              loading={monthsLoading}
              emptyText="No verified sales in the last 12 months."
            />
            <TrendChart
              title="Units Sold"
              description="Verified units per month"
              data={chartMonths}
              series={[{ key: "unitsSold", label: "Units sold" }]}
              kind="bar"
              valueType="number"
              loading={monthsLoading}
              emptyText="No units sold yet."
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <BarList
              title="Best-Selling Products"
              description="Ranked by verified units sold"
              items={bestSellers.map((p, idx) => ({
                key: p.id || String(idx),
                label: p.title,
                value: p.unitsSold,
                meta: `${formatMoney(p.gross)} gross · ${formatMoney(p.net)} net`,
                href: p.slug ? `/product/${p.slug}` : undefined,
              }))}
              loading={statsLoading}
              limit={5}
              emptyText="No sales yet. Your best sellers will appear here."
            />
            <BarList
              title="Product Performance"
              description="Verified gross sales per product"
              items={[...bestSellers]
                .sort((a, b) => b.gross - a.gross)
                .map((p, idx) => ({
                  key: p.id || String(idx),
                  label: p.title,
                  value: p.gross,
                  meta: `${p.unitsSold} sold · ${formatMoney(p.net)} net`,
                  href: p.slug ? `/product/${p.slug}` : undefined,
                }))}
              valueType="currency"
              loading={statsLoading}
              limit={5}
              emptyText="No verified sales yet."
            />
          </div>
          <div className="min-w-0">
            <div className="min-w-0">
              <DataTable
                title="Recent Sales"
                description="Your latest verified orders"
                columns={orderColumns.filter((c) => ["product", "amount", "net", "date"].includes(c.key))}
                data={soldOrders.slice(0, 6)}
                rowKey={(row, idx) => getId(row) || String(idx)}
                loading={ordersLoading}
                error={ordersError}
                onRetry={loadOrders}
                emptyTitle="No sales yet"
                actions={
                  <Button size="sm" variant="ghost" onClick={() => setActiveTab("orders")}>
                    View all
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Star className="h-4 w-4 text-primary" />
                  Recent Customer Reviews
                </CardTitle>
                <CardDescription>
                  {reviewsTotal} review{reviewsTotal === 1 ? "" : "s"}
                  {reviewsTotal > 0 ? ` · ${avgRating.toFixed(1)} average` : ""}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {reviewsLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-14 animate-pulse rounded-xl bg-muted" />
                    ))}
                  </div>
                ) : reviewsError ? (
                  <div className="space-y-2 text-sm text-destructive">
                    <p>{reviewsError}</p>
                    <Button size="sm" variant="outline" onClick={() => void loadReviews()}>
                      Retry
                    </Button>
                  </div>
                ) : reviews.length === 0 ? (
                  <p className="py-4 text-sm text-muted-foreground">No reviews yet. Buyers can review products after a verified purchase.</p>
                ) : (
                  <ul className="divide-y divide-border">
                    {reviews.slice(0, 4).map((r, idx) => {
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
                          <p className="mt-1 text-[11px] text-muted-foreground/80">
                            {String((r.buyer as RecordItem | undefined)?.name ?? "Verified buyer")} · {formatDate(r.createdAt)}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <Button size="sm" variant="outline" className="mt-4" onClick={() => setActiveTab("reviews")}>
                  All reviews
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Coins className="h-4 w-4 text-primary" />
                  Earnings Summary
                </CardTitle>
                <CardDescription>Verified sales after the {Math.round(PLATFORM_FEE_RATE * 100)}% platform commission</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {(
                  [
                    ["Gross sales", formatMoney(grossRevenue), ""],
                    [`Platform commission (${Math.round(PLATFORM_FEE_RATE * 100)}%)`, `− ${formatMoney(platformFees)}`, "text-muted-foreground"],
                  ] as const
                ).map(([k, v, cls]) => (
                  <div key={k} className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">{k}</span>
                    <span className={`font-semibold tabular-nums ${cls}`}>{statsLoading ? "…" : v}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                  <span className="font-medium">Net earnings ({Math.round((1 - PLATFORM_FEE_RATE) * 100)}%)</span>
                  <span className="font-display text-lg font-bold tabular-nums text-[hsl(var(--mint-strong))]">
                    {statsLoading ? "…" : formatMoney(netEarnings)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
                  <div
                    className="h-full rounded-full bg-[#178264] dark:bg-[#18B88A]"
                    style={{ width: grossRevenue > 0 ? `${Math.round((netEarnings / grossRevenue) * 100)}%` : "0%" }}
                  />
                </div>
                <Button size="sm" variant="outline" className="w-full" onClick={() => setActiveTab("earnings")}>
                  Earnings details
                </Button>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Receipt className="h-4 w-4 text-primary" />
                Approval Pipeline
              </CardTitle>
              <CardDescription>{totalProducts} products by status</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3 lg:grid-cols-5">
              {(["approved", "pending_review", "rejected", "draft", "archived"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setProductFilter(s);
                    setActiveTab("products");
                  }}
                  className="flex items-center justify-between gap-2 rounded-xl border border-transparent bg-muted/50 px-4 py-3 text-left transition hover:border-primary/20 hover:bg-primary/5"
                >
                  <StatusBadge status={s} />
                  <span className="font-display text-lg font-semibold">{statusCounts[s]}</span>
                </button>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "status" && (
        <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Receipt className="h-4 w-4 text-primary" />
                Approval Pipeline
              </CardTitle>
              <CardDescription>{totalProducts} products by status</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3 lg:grid-cols-5">
              {(["approved", "pending_review", "rejected", "draft", "archived"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setProductFilter(s);
                    setActiveTab("products");
                  }}
                  className="flex items-center justify-between gap-2 rounded-xl border border-transparent bg-muted/50 px-4 py-3 text-left transition hover:border-primary/20 hover:bg-primary/5"
                >
                  <StatusBadge status={s} />
                  <span className="font-display text-lg font-semibold">{statusCounts[s]}</span>
                </button>
              ))}
            </CardContent>
          </Card>
      )}

      {activeTab === "analytics" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <TrendChart
              title="Orders per Month"
              description="Verified orders containing your products"
              data={months.map((m) => ({ label: shortMonth(m), fullLabel: m.label, orders: m.orders }))}
              series={[{ key: "orders", label: "Orders" }]}
              kind="bar"
              valueType="number"
              loading={monthsLoading}
              emptyText="No verified orders in the last 12 months."
            />
            <TrendChart
              title="Platform Commission"
              description={`The ${Math.round(PLATFORM_FEE_RATE * 100)}% fee on your verified sales`}
              data={months.map((m) => ({ label: shortMonth(m), fullLabel: m.label, platformFee: m.platformFee }))}
              series={[{ key: "platformFee", label: "Commission" }]}
              kind="bar"
              loading={monthsLoading}
              emptyText="No commission charged yet."
            />
          </div>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <BarList
              title="Product Performance"
              description="Verified gross sales per product"
              items={[...bestSellers]
                .sort((a, b) => b.gross - a.gross)
                .map((p, idx) => ({
                  key: p.id || String(idx),
                  label: p.title,
                  value: p.gross,
                  meta: `${p.unitsSold} sold · ${formatMoney(p.net)} net`,
                  href: p.slug ? `/product/${p.slug}` : undefined,
                }))}
              valueType="currency"
              loading={statsLoading}
              limit={10}
              emptyText="No verified sales yet."
            />
            <BarList
              title="Ratings by Product"
              description="Average published rating (out of 5)"
              items={ratingsByProduct}
              loading={reviewsLoading}
              error={reviewsError}
              limit={10}
              emptyText="No reviews yet."
            />
          </div>
        </div>
      )}

      {activeTab === "notifications" && <NotificationsPanel role="SELLER" />}
      {activeTab === "settings" && <AccountSettings mode="settings" />}

      {view === "products" && rejectedProducts.length > 0 && (
        <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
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
                  <p className="text-xs text-muted-foreground">{moderationReason(row) || "No reason was provided."}</p>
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

      {view === "products" && (
        <DataTable
          title="My Products"
          description="Create, edit, upload files, and track admin review status."
          columns={productColumns}
          data={visibleProducts}
          rowKey={(row, idx) => getId(row) || String(idx)}
          loading={productsLoading}
          error={productsError}
          onRetry={loadProducts}
          emptyTitle={productFilter === "all" ? "No products listed yet" : "No products with this status"}
          emptyDescription="Upload your first UI kit, template, or asset to submit it for review."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter products by status"
                className={selectClass}
                value={productFilter}
                onChange={(e) => setProductFilter(e.target.value)}
              >
                <option value="all">All statuses ({products.length})</option>
                {SELLER_PRODUCT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {PRODUCT_STATUS_LABELS[s]} ({products.filter((p) => normalizeStatus(p.status) === s).length})
                  </option>
                ))}
              </select>
              <Button size="sm" onClick={openCreateModal}>
                <UploadCloud className="h-3.5 w-3.5" />
                Upload Product
              </Button>
            </div>
          }
        />
      )}

      {activeTab === "orders" && (
        <DataTable
          title="Sales"
          description="Orders containing your products. Amounts are your items only."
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
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              title="Gross Sales"
              value={formatMoney(grossRevenue)}
              subtitle="Net of refunds"
              icon={ShoppingBag}
              loading={statsLoading || ordersLoading}
            />
            <StatCard
              title="Platform Fee (10%)"
              value={formatMoney(platformFees)}
              subtitle="PixelMart commission"
              icon={Receipt}
              tone="navy"
              loading={statsLoading || ordersLoading}
            />
            <StatCard
              title="Net Earnings (90%)"
              value={formatMoney(netEarnings)}
              subtitle="Your share"
              icon={Coins}
              tone="mint"
              loading={statsLoading || ordersLoading}
            />
          </div>
          <DataTable
            title="Monthly Earnings"
            description="Last 12 months of verified sales."
            columns={monthColumns}
            data={[...months].reverse()}
            rowKey={(m) => m.month}
            loading={monthsLoading}
            emptyTitle="No earnings yet"
            emptyDescription="Monthly totals appear after your first sale."
          />
          <DataTable
            title="Transactions"
            description="10% platform fee and 90% creator share per paid order."
            columns={transactionColumns}
            data={soldOrders}
            rowKey={(row, idx) => getId(row) || String(idx)}
            loading={ordersLoading}
            error={ordersError}
            onRetry={loadOrders}
            emptyTitle="No transactions yet"
            emptyDescription="Completed sales and payout calculations appear here."
          />
        </div>
      )}

      {activeTab === "reviews" && (
        <DataTable
          title="Product Reviews"
          description={
            filteredReviews.length > 0
              ? `${filteredReviews.length} review${filteredReviews.length === 1 ? "" : "s"}${
                  filteredPublished.length > 0 ? ` · average ${filteredAvg.toFixed(1)}★ from ${filteredPublished.length} published` : ""
                }${
                  reviewsPublicOnly ? " · published reviews only" : ""
                }`
              : "Verified buyer reviews across your catalog."
          }
          columns={reviewColumns}
          data={filteredReviews}
          rowKey={(row, idx) => getId(row) || String(idx)}
          loading={reviewsLoading}
          error={reviewsError}
          onRetry={loadReviews}
          emptyTitle={reviews.length > 0 ? "No reviews match these filters" : "No reviews yet"}
          emptyDescription="Customer ratings and comments on your products will appear here."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter reviews by product"
                className={selectClass}
                value={reviewProduct}
                onChange={(e) => setReviewProduct(e.target.value)}
              >
                <option value="all">All products</option>
                {reviewProductOptions.map(([id, title]) => (
                  <option key={id} value={id}>
                    {title}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter reviews by rating"
                className={selectClass}
                value={reviewRating}
                onChange={(e) => setReviewRating(e.target.value)}
              >
                <option value="all">All ratings</option>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={String(n)}>
                    {n} star{n === 1 ? "" : "s"} ({reviews.filter((r) => Number(r.rating) === n).length})
                  </option>
                ))}
              </select>
            </div>
          }
        />
      )}

      {activeTab === "profile" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Store className="h-4 w-4 text-primary" />
                Shop Profile
              </CardTitle>
              <CardDescription>
                {shopEditable
                  ? "How buyers see your store."
                  : "How buyers see your store. Editing shop details isn't available on this server yet."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveShop} className="space-y-4">
                {msgBox(shopMsg)}
                <div className="space-y-2">
                  <Label htmlFor="shop-name">Shop name</Label>
                  <Input
                    id="shop-name"
                    value={shop.shopName}
                    maxLength={80}
                    disabled={!shopEditable}
                    onChange={(e) => setShop((s) => ({ ...s, shopName: e.target.value }))}
                  />
                  {Boolean(shopMeta?.shopSlug) && (
                    <p className="text-[11px] text-muted-foreground">Shop handle: {String(shopMeta?.shopSlug)}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shop-bio">Bio</Label>
                  <textarea
                    id="shop-bio"
                    rows={4}
                    maxLength={2000}
                    disabled={!shopEditable}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
                    value={shop.bio}
                    onChange={(e) => setShop((s) => ({ ...s, bio: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="shop-website">Website</Label>
                    <Input
                      id="shop-website"
                      type="url"
                      placeholder="https://…"
                      disabled={!shopEditable}
                      value={shop.website}
                      onChange={(e) => setShop((s) => ({ ...s, website: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="shop-logo">Logo URL</Label>
                    <Input
                      id="shop-logo"
                      type="url"
                      placeholder="https://…"
                      disabled={!shopEditable}
                      value={shop.logoUrl}
                      onChange={(e) => setShop((s) => ({ ...s, logoUrl: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shop-banner">Banner URL</Label>
                  <Input
                    id="shop-banner"
                    type="url"
                    placeholder="https://…"
                    disabled={!shopEditable}
                    value={shop.bannerUrl}
                    onChange={(e) => setShop((s) => ({ ...s, bannerUrl: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shop-links">Portfolio links (one per line)</Label>
                  <textarea
                    id="shop-links"
                    rows={3}
                    disabled={!shopEditable}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
                    value={shop.links}
                    onChange={(e) => setShop((s) => ({ ...s, links: e.target.value }))}
                  />
                </div>
                {Boolean(shopMeta?.payoutEmail) && (
                  <p className="text-[11px] text-muted-foreground">
                    Payout email: {String(shopMeta?.payoutEmail)}
                    {shopMeta?.approvedAt ? ` · seller since ${formatDate(shopMeta.approvedAt)}` : ""}
                  </p>
                )}
                {shopEditable && (
                  <Button type="submit" disabled={shopBusy}>
                    {shopBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                    Save Shop
                  </Button>
                )}
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Pencil className="h-4 w-4 text-primary" />
                Account
              </CardTitle>
              <CardDescription>Your personal name and avatar.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveAccount} className="space-y-4">
                {msgBox(accountMsg)}
                <div className="space-y-2">
                  <Label htmlFor="seller-name">Full Name</Label>
                  <Input
                    id="seller-name"
                    value={accountName}
                    maxLength={80}
                    onChange={(e) => setAccountName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="seller-image">Avatar URL</Label>
                  <Input
                    id="seller-image"
                    type="url"
                    placeholder="https://… (leave empty for initials)"
                    value={accountImage}
                    onChange={(e) => setAccountImage(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="seller-email">Email</Label>
                  <Input id="seller-email" value={accountEmail} disabled />
                </div>
                <Button type="submit" disabled={accountBusy}>
                  {accountBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Account
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Create / Edit Product Modal */}
      <DashboardDialog
        open={productModalOpen}
        onOpenChange={(open) => {
          // Keep the dialog open while files are uploading.
          if (!open && formBusy) return;
          setProductModalOpen(open);
          if (!open && window.location.pathname === "/dashboard/seller/products/add") {
            window.history.replaceState(null, "", "/dashboard/seller/products");
          }
        }}
        title={editingProduct ? "Edit Product" : "Upload New Product"}
        description="Upload images and files securely, then submit your product for admin review."
        className="max-w-xl"
      >
        <SellerProductForm
          key={formKey}
          product={editingProduct}
          categories={categories}
          categoriesError={categoriesError}
          onCancel={() => setProductModalOpen(false)}
          onSaved={handleProductSaved}
          onBusyChange={setFormBusy}
        />
      </DashboardDialog>

      {/* Reply Dialog */}
      <DashboardDialog
        open={Boolean(replyingTo)}
        onOpenChange={(open) => !open && !replyBusy && setReplyingTo(null)}
        title="Reply to review"
        description="Your reply is shown publicly under the buyer's review."
      >
        <form onSubmit={handleReply} className="space-y-4">
          {replyError && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {replyError}
            </p>
          )}
          {replyingTo && (
            <blockquote className="rounded-xl bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              <span className="font-semibold text-amber-500">{String(replyingTo.rating ?? "")}★</span>{" "}
              {String(replyingTo.comment ?? "")}
            </blockquote>
          )}
          <div className="space-y-2">
            <Label htmlFor="reply-text">Your reply</Label>
            <textarea
              id="reply-text"
              rows={4}
              maxLength={1500}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={replyBusy} onClick={() => setReplyingTo(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={replyBusy}>
              {replyBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              Post reply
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
            <strong className="text-foreground">{String(deletingProduct?.title ?? "this product")}</strong>?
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

const SELLER_TITLES: Record<string, string> = {
  overview: "Seller Dashboard",
  products: "My Products",
  orders: "Sales",
  earnings: "Earnings",
  reviews: "Reviews & Ratings",
  profile: "Store Profile",
  status: "Product Status",
  analytics: "Analytics",
  notifications: "Notifications",
  settings: "Settings",
};
