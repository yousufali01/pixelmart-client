import { apiRequest, extractArray } from "@/lib/dashboard-api";

type RecordItem = Record<string, unknown>;

/** Backend product statuses (Product.status). */
export const SELLER_PRODUCT_STATUSES = ["draft", "pending_review", "approved", "rejected", "archived"] as const;
export type SellerProductStatus = (typeof SELLER_PRODUCT_STATUSES)[number];

/** Order statuses that count as a sale for the seller (backend SOLD_STATUSES). */
export const SOLD_ORDER_STATUSES = ["paid", "fulfilled", "partially_refunded"];

export const PLATFORM_FEE_RATE = 0.1;

/** Product status as the backend stores it (lowercase; legacy "pending" = "pending_review"). */
export function normalizeStatus(value: unknown): string {
  const s = String(value ?? "").trim().toLowerCase();
  return s === "pending" ? "pending_review" : s;
}

/** Order / review status in lowercase (order "pending" means awaiting payment, not review). */
export function lowerStatus(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

/**
 * Reads every page of a paginated list endpoint (the backend caps `limit` at 50).
 * Stops after `maxPages` so a runaway list can't hang the dashboard.
 */
export async function fetchAllPages(path: string, maxPages = 20): Promise<RecordItem[]> {
  const out: RecordItem[] = [];
  const sep = path.includes("?") ? "&" : "?";
  for (let page = 1; page <= maxPages; page++) {
    const res = await apiRequest<unknown>(`${path}${sep}limit=50&page=${page}`);
    const batch = extractArray<RecordItem>(res.data);
    out.push(...batch);
    const total = Number(res.meta?.total);
    const totalPages = Number(res.meta?.totalPages);
    if (batch.length < 50) break;
    if (Number.isFinite(total) && out.length >= total) break;
    if (Number.isFinite(totalPages) && page >= totalPages) break;
  }
  return out;
}

export interface MonthPoint {
  month: string; // YYYY-MM
  label: string; // "Jan 26"
  orders: number;
  unitsSold: number;
  gross: number;
  platformFee: number;
  netEarnings: number;
}

const round = (n: number) => Math.round(n * 100) / 100;

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(key: string) {
  const [y, m] = key.split("-").map(Number);
  if (!y || !m) return key;
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "short", year: "2-digit" });
}

/** The last `count` calendar months, oldest first, each with zero totals. */
export function emptyMonths(count = 12, now = new Date()): MonthPoint[] {
  const out: MonthPoint[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const key = monthKey(new Date(now.getFullYear(), now.getMonth() - i, 1));
    out.push({ month: key, label: monthLabel(key), orders: 0, unitsSold: 0, gross: 0, platformFee: 0, netEarnings: 0 });
  }
  return out;
}

/** Maps `GET /dashboard/seller` → `monthlyHistory` when the backend provides it. */
export function monthsFromServer(rows: unknown): MonthPoint[] | null {
  if (!Array.isArray(rows)) return null;
  return (rows as RecordItem[])
    .map((r) => {
      const key = String(r.month ?? r._id ?? "");
      return {
        month: key,
        label: monthLabel(key),
        orders: Number(r.orders ?? r.ordersCount ?? 0),
        unitsSold: Number(r.unitsSold ?? 0),
        gross: Number(r.gross ?? 0),
        platformFee: Number(r.platformFee ?? 0),
        netEarnings: Number(r.netEarnings ?? 0),
      };
    })
    .filter((r) => /^\d{4}-\d{2}$/.test(r.month));
}

/**
 * Fallback: builds the same monthly series from the seller's own orders
 * (`GET /seller/orders` → sellerGross / platformFee / sellerNet per order).
 */
export function monthsFromOrders(orders: RecordItem[], count = 12): MonthPoint[] {
  const months = emptyMonths(count);
  const byKey = new Map(months.map((m) => [m.month, m]));
  for (const o of orders) {
    if (!SOLD_ORDER_STATUSES.includes(lowerStatus(o.status))) continue;
    const d = new Date(String(o.paidAt ?? o.createdAt ?? ""));
    if (Number.isNaN(d.getTime())) continue;
    const bucket = byKey.get(monthKey(d));
    if (!bucket) continue;
    const gross = Number(o.netGross ?? o.sellerGross ?? 0);
    const items = Array.isArray(o.items) ? (o.items as RecordItem[]) : [];
    bucket.orders += 1;
    bucket.unitsSold += items.reduce((s, i) => s + Number(i.quantity ?? 1), 0);
    bucket.gross = round(bucket.gross + gross);
    bucket.platformFee = round(bucket.platformFee + Number(o.netPlatformFee ?? o.platformFee ?? gross * PLATFORM_FEE_RATE));
    bucket.netEarnings = round(
      bucket.netEarnings + Number(o.netSellerEarnings ?? o.sellerNet ?? gross * (1 - PLATFORM_FEE_RATE))
    );
  }
  return months;
}
