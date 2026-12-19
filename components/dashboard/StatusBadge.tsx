import { Badge, type BadgeProps } from "@/components/ui/badge";

const STATUS_VARIANTS: Record<string, BadgeProps["variant"]> = {
  APPROVED: "mint",
  ACTIVE: "mint",
  COMPLETED: "mint",
  PAID: "mint",
  FULFILLED: "mint",
  SUCCEEDED: "mint",
  PUBLISHED: "mint",
  VERIFIED: "mint",
  VISIBLE: "mint",
  PENDING: "violet",
  PENDING_REVIEW: "violet",
  IN_REVIEW: "violet",
  PROCESSING: "violet",
  DRAFT: "secondary",
  ARCHIVED: "secondary",
  BUYER: "secondary",
  SELLER: "violet",
  ADMIN: "navy",
  REJECTED: "destructive",
  FAILED: "destructive",
  CANCELLED: "destructive",
  REFUNDED: "destructive",
  BANNED: "destructive",
  SUSPENDED: "destructive",
  HIDDEN: "destructive",
  FLAGGED: "destructive",
  REVOKED: "destructive",
  LIMIT_REACHED: "secondary",
  PARTIALLY_REFUNDED: "violet",
  REQUIRES_PAYMENT: "violet",
  EXPIRED: "secondary",
  WITHDRAWN: "secondary",
};

export function StatusBadge({ status }: { status?: string | null }) {
  const label = (status || "UNKNOWN").toUpperCase();
  const variant = STATUS_VARIANTS[label] ?? "outline";
  return <Badge variant={variant}>{label.replace(/_/g, " ")}</Badge>;
}
