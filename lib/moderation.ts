/**
 * Product moderation helpers shared by the admin and seller dashboards.
 * The rejection-reason rules mirror the backend's `rejectProductSchema`, so the
 * admin gets instant feedback; the server still enforces them.
 */

export const PRODUCT_STATUSES = ["pending_review", "approved", "rejected", "archived", "draft"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  pending_review: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
  archived: "Archived",
  draft: "Draft",
};

export const MIN_REJECTION_REASON_LENGTH = 15;
export const MAX_REJECTION_REASON_LENGTH = 1000;

/** Normalizes any backend/legacy status value (e.g. `PENDING`, `pending_review`). */
export function normalizeProductStatus(value: unknown): ProductStatus | "unknown" {
  const raw = String(value ?? "").trim().toLowerCase();
  if (raw === "pending" || raw === "in_review") return "pending_review";
  return (PRODUCT_STATUSES as readonly string[]).includes(raw) ? (raw as ProductStatus) : "unknown";
}

/** Returns a message when the reason is not specific enough for the seller to act on. */
export function rejectionReasonError(reason: string): string | null {
  const value = reason.trim();
  if (value.length < MIN_REJECTION_REASON_LENGTH) {
    return `Explain what the seller needs to fix (at least ${MIN_REJECTION_REASON_LENGTH} characters, ${value.length}/${MIN_REJECTION_REASON_LENGTH}).`;
  }
  if (value.length > MAX_REJECTION_REASON_LENGTH) {
    return `Keep the reason under ${MAX_REJECTION_REASON_LENGTH} characters.`;
  }
  const words = value.match(/\p{L}{2,}/gu) ?? [];
  const distinct = new Set(value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")).size;
  if (words.length < 3 || distinct < 5) {
    return "Write a real sentence describing what the seller needs to fix (at least three words).";
  }
  return null;
}

/** The moderation note stored on a product (`moderation.reason`), if any. */
export function moderationReason(row: Record<string, unknown>): string {
  const moderation = row.moderation as Record<string, unknown> | null | undefined;
  const reason = moderation?.reason ?? row.rejectionReason ?? row.moderationNote ?? "";
  return String(reason ?? "").trim();
}
