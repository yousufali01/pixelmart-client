"use client";

/**
 * Checkout state shared by the checkout, success and cancel pages.
 *
 * Nothing on the success URL is trusted as proof of payment: `session_id` only
 * says which checkout attempt to look up. Payment and order status always come
 * from the backend.
 */

import { ApiError, apiRequest } from "@/lib/dashboard-api";

type RecordItem = Record<string, unknown>;

const PENDING_KEY = "pixelmart_pending_checkouts_v1";
const MAX_RECORDS = 10;

/** One checkout attempt started from this browser. */
export interface PendingCheckout {
  orderId: string;
  paymentId: string;
  sessionId: string;
  /** Product ids bought, removed from the cart once payment is confirmed. */
  productIds: string[];
  /** True when the order came from the cart (not "Buy now"). */
  fromCart: boolean;
  createdAt: number;
  /** Set once a confirmed payment has cleared the purchased items from the cart. */
  cartCleared?: boolean;
}

function readRecords(): PendingCheckout[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(PENDING_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRecords(records: PendingCheckout[]) {
  try {
    window.localStorage.setItem(PENDING_KEY, JSON.stringify(records.slice(0, MAX_RECORDS)));
  } catch {
    // storage full or disabled: verification still works through the backend endpoint
  }
}

export function savePendingCheckout(record: PendingCheckout) {
  const others = readRecords().filter((r) => r.sessionId !== record.sessionId && r.orderId !== record.orderId);
  writeRecords([record, ...others]);
}

export function findPendingCheckout(sessionId: string): PendingCheckout | null {
  return readRecords().find((r) => r.sessionId === sessionId) ?? null;
}

/** The most recent attempt (used by the cancel page, which Stripe gives no id). */
export function latestPendingCheckout(): PendingCheckout | null {
  return readRecords()[0] ?? null;
}

export function markCartCleared(sessionId: string) {
  writeRecords(readRecords().map((r) => (r.sessionId === sessionId ? { ...r, cartCleared: true } : r)));
}

/* ------------------------------------------------------------ verification */

export type CheckoutState =
  | "paid"
  /** The order is paid, but by a different checkout; this one was refunded or never charged. */
  | "already_paid"
  | "pending"
  | "failed"
  | "expired"
  | "cancelled"
  | "refunded"
  | "unknown";

export interface CheckoutVerification {
  state: CheckoutState;
  orderId: string;
  orderNumber: string;
  paymentStatus: string;
  orderStatus: string;
  subtotal: number | null;
  total: number | null;
  currency: string;
  failureMessage: string;
  items: {
    productId: string;
    title: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }[];
  paidAt: string;
  createdAt: string;
  /** Hosted Checkout URL to resume an unfinished payment, when the backend offers one. */
  checkoutUrl: string;
}

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const numOrNull = (v: unknown) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));

/** Combines payment + order status into one buyer-facing state (backend values only). */
export function resolveCheckoutState(paymentStatus: string, orderStatus: string, expiresAt?: unknown): CheckoutState {
  const pay = paymentStatus.toLowerCase();
  const order = orderStatus.toLowerCase();
  if (order === "refunded" || pay === "refunded") return "refunded";
  if (pay === "succeeded" || order === "paid" || order === "fulfilled" || order === "partially_refunded") return "paid";
  if (order === "cancelled" || order === "canceled" || pay === "cancelled" || pay === "canceled") return "cancelled";
  if (pay === "failed" || order === "failed") return "failed";
  if (pay === "expired") return "expired";
  if (pay === "requires_payment" || order === "pending") {
    const exp = expiresAt ? new Date(String(expiresAt)).getTime() : NaN;
    if (Number.isFinite(exp) && exp < Date.now()) return "expired";
    return "pending";
  }
  return "unknown";
}

function fromOrder(order: RecordItem | null, payment: RecordItem | null, extra: RecordItem = {}): CheckoutVerification {
  const items = Array.isArray(order?.items) ? (order?.items as RecordItem[]) : Array.isArray(extra.items) ? (extra.items as RecordItem[]) : [];
  const paymentStatus = str(extra.paymentStatus ?? payment?.status);
  const orderStatus = str(extra.orderStatus ?? order?.status);
  let state = resolveCheckoutState(paymentStatus, orderStatus, extra.checkoutExpiresAt);
  const orderPaid = ["paid", "fulfilled", "partially_refunded"].includes(orderStatus.toLowerCase());
  // GET /payments/session/:id says whether *this* session paid the order.
  if (extra.paidThisOrder === false && orderPaid) state = "already_paid";
  return {
    state,
    orderId: str(extra.orderId ?? order?.id ?? payment?.orderId),
    orderNumber: str(extra.orderNumber ?? order?.orderNumber),
    paymentStatus,
    orderStatus,
    subtotal: numOrNull(extra.subtotal ?? order?.subtotal),
    total: numOrNull(extra.total ?? order?.total ?? extra.amount ?? payment?.amount),
    currency: str(extra.currency ?? order?.currency ?? payment?.currency) || "USD",
    failureMessage: str(extra.failureMessage ?? payment?.failureMessage),
    items: items.map((i) => {
      const unitPrice = Number(i.unitPrice ?? 0) || 0;
      const quantityRaw = Number(i.quantity ?? 1);
      const quantity = Number.isFinite(quantityRaw) && quantityRaw > 0 ? Math.floor(quantityRaw) : 1;
      const lineTotalRaw = Number(i.lineTotal);
      const lineTotal = Number.isFinite(lineTotalRaw) ? lineTotalRaw : unitPrice * quantity;
      return {
        productId: str(i.productId),
        title: str(i.title) || "Digital product",
        unitPrice,
        quantity,
        lineTotal,
      };
    }),
    paidAt: str(extra.paidAt ?? order?.paidAt),
    createdAt: str(extra.createdAt ?? order?.createdAt),
    // Only Stripe's hosted checkout may be offered as a "resume payment" link.
    checkoutUrl: /^https:\/\/checkout\.stripe\.com\//.test(str(extra.checkoutUrl)) ? str(extra.checkoutUrl) : "",
  };
}

export class CheckoutVerificationError extends Error {
  constructor(message: string, readonly kind: "not-found" | "forbidden" | "unverifiable" | "network") {
    super(message);
    this.name = "CheckoutVerificationError";
  }
}

const isMissingRoute = (err: unknown) => err instanceof ApiError && err.status === 404 && /route not found/i.test(err.message);

/**
 * Verifies a Stripe Checkout session with the backend.
 * 1. `GET /payments/session/:sessionId` (buyer-owned lookup, when the backend has it).
 * 2. Otherwise this browser's own record of the attempt: the URL's session_id
 *    must match the session the backend returned at checkout, then the status
 *    is read from `GET /payments/:paymentId` and `GET /orders/:orderId`.
 */
export async function verifyCheckoutSession(sessionId: string): Promise<CheckoutVerification> {
  try {
    const res = await apiRequest<RecordItem>(`/payments/session/${encodeURIComponent(sessionId)}`);
    const data = res.data ?? {};
    return fromOrder((data.order as RecordItem) ?? null, (data.payment as RecordItem) ?? null, data);
  } catch (err) {
    if (!isMissingRoute(err)) {
      if (err instanceof ApiError && err.status === 404) {
        throw new CheckoutVerificationError("We couldn't find this checkout session.", "not-found");
      }
      if (err instanceof ApiError && err.status === 403) {
        throw new CheckoutVerificationError("This checkout belongs to a different account.", "forbidden");
      }
      if (err instanceof ApiError && err.status === 401) throw err;
      if (!(err instanceof ApiError)) throw new CheckoutVerificationError("Network error while verifying payment.", "network");
      throw err;
    }
  }

  const record = findPendingCheckout(sessionId);
  if (!record) {
    throw new CheckoutVerificationError(
      "This payment can't be verified from this browser. Check your order history for its status.",
      "unverifiable"
    );
  }
  return verifyOrder(record.orderId, record.paymentId);
}

/** Reads an order (and its payment, when known) straight from the backend. */
export async function verifyOrder(orderId: string, paymentId?: string): Promise<CheckoutVerification> {
  const orderRes = await apiRequest<RecordItem>(`/orders/${encodeURIComponent(orderId)}`);
  const order = orderRes.data ?? null;
  const pid = paymentId || str(order?.paymentId);
  let payment: RecordItem | null = null;
  if (pid) {
    payment = await apiRequest<RecordItem>(`/payments/${encodeURIComponent(pid)}`)
      .then((r) => r.data ?? null)
      .catch(() => null);
  }
  return fromOrder(order, payment);
}

/**
 * Starts (or resumes) hosted Stripe Checkout for an existing order. The backend
 * reuses an open session, so retrying never creates a second charge.
 */
export async function startStripeCheckout(params: {
  orderId: string;
  productIds: string[];
  fromCart: boolean;
}): Promise<string> {
  const res = await apiRequest<RecordItem>("/payments/checkout", {
    method: "POST",
    body: JSON.stringify({ orderId: params.orderId }),
  });
  const url = str(res.data?.url ?? res.data?.checkoutUrl);
  const sessionId = str(res.data?.sessionId);
  if (!url || !/^https:\/\/checkout\.stripe\.com\//.test(url)) {
    // Only Stripe's hosted checkout is an acceptable redirect target.
    if (!(url && process.env.NODE_ENV !== "production" && /^http:\/\/localhost(:\d+)?\//.test(url))) {
      throw new Error("Stripe Checkout URL was not returned by the server.");
    }
  }
  if (sessionId) {
    savePendingCheckout({
      orderId: params.orderId,
      paymentId: str(res.data?.paymentId),
      sessionId,
      productIds: params.productIds,
      fromCart: params.fromCart,
      createdAt: Date.now(),
    });
  }
  return url;
}
