/**
 * Buyer download helpers.
 *
 * Flow: POST /api/v1/downloads/:orderId/:itemId (session cookie, same-origin
 * proxy) mints a short-lived signed token; the browser then opens
 * `/download/<token>`, which next.config.ts proxies to the backend. The backend
 * checks the token, the order and the limits again, then streams the file or
 * redirects to a short-lived signed storage URL. No permanent storage URL ever
 * reaches the client.
 */

import { apiRequest } from "@/lib/dashboard-api";

type RecordItem = Record<string, unknown>;

const DOWNLOAD_PATH = /^\/download\/[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

/**
 * Turns the backend's `downloadUrl` (absolute, on the API origin) into the
 * same-origin path `/download/<jwt>`, which next.config.ts proxies to the
 * configured backend. Only the token path is kept: the browser never follows
 * whatever host the response named, so a tampered response cannot send the
 * buyer elsewhere. Anything that is not exactly `/download/<jwt>` is refused.
 */
export function toProxiedDownloadPath(downloadUrl: string): string | null {
  if (!downloadUrl) return null;
  let url: URL;
  try {
    url = new URL(downloadUrl, window.location.origin);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol) || !DOWNLOAD_PATH.test(url.pathname) || url.search || url.hash) return null;
  return url.pathname;
}

export type DownloadAvailability =
  | { state: "available"; remaining: number; max: number }
  | { state: "limit"; max: number }
  | { state: "revoked"; reason: string }
  | { state: "no-files" }
  | { state: "unpaid"; reason: string };

/** One purchased order item from GET /downloads (the buyer's library). */
export interface LibraryItem {
  key: string;
  orderId: string;
  orderNumber: string;
  itemId: string;
  productId: string;
  title: string;
  slug: string;
  purchasedAt: unknown;
  files: { index: number; fileName: string; sizeBytes: number }[];
  maxDownloads: number;
  usedCount: number;
  revoked: boolean;
  revokedReason: string;
  /** Server verdict (GET /downloads): available | refunded | unpaid | revoked | limit_reached | no_files. */
  serverStatus: string;
  serverReason: string;
  /** Server's `downloadable` flag; null when an older backend omits it. */
  serverDownloadable: boolean | null;
  versionChanged: boolean;
  lastDownloadedAt: unknown;
  orderStatus: string;
}

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const num = (v: unknown, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

export function toLibraryItem(row: RecordItem): LibraryItem | null {
  const orderId = str(row.orderId);
  const itemId = str(row.itemId);
  if (!orderId || !itemId) return null;
  const files = Array.isArray(row.files) ? (row.files as RecordItem[]) : [];
  return {
    key: `${orderId}:${itemId}`,
    orderId,
    orderNumber: str(row.orderNumber),
    itemId,
    productId: str(row.productId),
    title: str(row.title) || "Digital product",
    slug: str(row.slug),
    purchasedAt: row.purchasedAt ?? row.paidAt ?? row.createdAt,
    files: files.map((f, i) => ({
      index: Number.isInteger(f.index) ? Number(f.index) : i,
      fileName: str(f.fileName) || `File ${i + 1}`,
      sizeBytes: num(f.sizeBytes),
    })),
    maxDownloads: num(row.maxDownloads, 0),
    usedCount: num(row.usedCount, 0),
    revoked: Boolean(row.revoked),
    revokedReason: str(row.revokedReason ?? row.revokeReason),
    serverStatus: str(row.downloadStatus).toLowerCase(),
    serverReason: str(row.unavailableReason),
    serverDownloadable: typeof row.downloadable === "boolean" ? row.downloadable : null,
    versionChanged: Boolean(row.versionChanged ?? row.outdated),
    lastDownloadedAt: row.lastDownloadedAt ?? null,
    orderStatus: str(row.orderStatus ?? row.status ?? "paid").toLowerCase(),
  };
}

const PAID_STATUSES = new Set(["paid", "fulfilled", "completed", "succeeded"]);

export function availabilityOf(item: LibraryItem): DownloadAvailability {
  const remaining = Math.max(0, item.maxDownloads - item.usedCount);
  switch (item.serverStatus) {
    case "available":
      return { state: "available", remaining, max: item.maxDownloads };
    case "limit_reached":
      return { state: "limit", max: item.maxDownloads };
    case "refunded":
      return { state: "revoked", reason: "Order refunded" };
    case "revoked":
      return { state: "revoked", reason: item.serverReason || "Access revoked" };
    case "unpaid":
      return { state: "unpaid", reason: "Payment not completed" };
    case "no_files":
      return { state: "no-files" };
    default:
      if (item.serverDownloadable === false) {
        return { state: "revoked", reason: item.serverReason || "Download unavailable" };
      }
      break; // older backend: derive it below
  }
  if (item.orderStatus === "refunded") return { state: "revoked", reason: "Order refunded" };
  if (item.orderStatus && !PAID_STATUSES.has(item.orderStatus) && item.orderStatus !== "partially_refunded") {
    return { state: "unpaid", reason: "Payment not completed" };
  }
  if (item.revoked) return { state: "revoked", reason: item.revokedReason || "Access revoked" };
  if (item.files.length === 0) return { state: "no-files" };
  if (item.maxDownloads > 0 && item.usedCount >= item.maxDownloads) return { state: "limit", max: item.maxDownloads };
  return {
    state: "available",
    remaining: Math.max(0, item.maxDownloads - item.usedCount),
    max: item.maxDownloads,
  };
}

/** Availability shown on the Orders tab, from the order's own status. */
export function orderDownloadLabel(status: unknown): { tone: "ok" | "wait" | "off"; label: string } {
  const s = str(status).toLowerCase();
  if (PAID_STATUSES.has(s)) return { tone: "ok", label: "Downloads ready" };
  if (s === "partially_refunded") return { tone: "ok", label: "Some items refunded" };
  if (s === "refunded") return { tone: "off", label: "Refunded · access revoked" };
  if (s === "pending") return { tone: "wait", label: "Awaiting payment" };
  if (s === "failed") return { tone: "off", label: "Payment failed" };
  if (s === "cancelled") return { tone: "off", label: "Cancelled" };
  return { tone: "wait", label: "Unavailable" };
}

/**
 * Loads `/download/<token>` in its own hidden iframe so several downloads can
 * run at once (top-level navigations would cancel each other). A successful
 * response is an attachment and never fires `load`; an error response is a
 * same-origin JSON page (via the proxy), so its message can be read and shown.
 */
function deliverInIframe(path: string, timeoutMs = 4000): Promise<void> {
  return new Promise((resolve, reject) => {
    const frame = document.createElement("iframe");
    frame.style.display = "none";
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    let settled = false;
    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      // Keep the frame alive long enough for the browser to hand the file off.
      window.setTimeout(() => frame.remove(), 60_000);
      if (err) reject(err);
      else resolve();
    };
    frame.addEventListener("load", () => {
      let message = "The download could not be started. Please try again.";
      try {
        const text = frame.contentDocument?.body?.innerText?.trim() ?? "";
        if (!text) return finish(); // blank document: the browser took the file
        const parsed = JSON.parse(text) as { message?: string };
        if (parsed?.message) message = parsed.message;
      } catch {
        // Unreadable (cross-origin storage page) or non-JSON: keep the generic message.
      }
      finish(new Error(message));
    });
    window.setTimeout(() => finish(), timeoutMs);
    frame.src = path;
    document.body.appendChild(frame);
  });
}

/**
 * Mints a token for one file of one order item, then starts that download.
 * Resolves once the browser has taken the file; rejects with the server's
 * reason (unpaid, revoked, expired, limit reached, ...) otherwise.
 */
export async function startDownload(orderId: string, itemId: string, fileIndex: number): Promise<{ fileName: string }> {
  const res = await apiRequest<RecordItem>(
    `/downloads/${encodeURIComponent(orderId)}/${encodeURIComponent(itemId)}`,
    { method: "POST", body: JSON.stringify({ fileIndex }) }
  );
  const path = toProxiedDownloadPath(str(res.data?.downloadPath ?? res.data?.downloadUrl ?? res.data?.url));
  if (!path) throw new Error("The server returned an invalid download link. Please try again.");
  await deliverInIframe(path);
  return { fileName: str(res.data?.fileName) };
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}
