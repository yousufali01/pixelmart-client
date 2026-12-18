import { BadgeCheck, MessageSquare, ThumbsUp } from "lucide-react";

import { Avatar } from "@/components/product/Avatar";
import { RatingStars } from "@/components/product/RatingStars";
import { ReviewForm } from "@/components/product/ReviewForm";
import { MotionSection } from "@/components/shared/MotionSection";
import { getProductReviews } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { ProductReview } from "@/lib/types";

const TONES = ["violet", "navy", "mint"] as const;

/** Star distribution computed from the reviews actually returned by the API. */
function breakdown(reviews: ProductReview[]) {
  const counts = [0, 0, 0, 0, 0]; // index 0 = 5 stars … index 4 = 1 star
  for (const review of reviews) {
    const stars = Math.min(5, Math.max(1, Math.round(review.rating)));
    counts[5 - stars] += 1;
  }
  return counts;
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function toneOf(seed: string) {
  let hash = 0;
  for (const ch of seed) hash = (hash + ch.charCodeAt(0)) % TONES.length;
  return TONES[hash];
}

export async function ReviewSection({
  productId,
  rating,
  reviewCount,
}: {
  productId?: string;
  rating: number;
  reviewCount: number;
}) {
  const result = await getProductReviews(productId);
  const reviews = result.ok ? result.data.items : [];
  const counts = breakdown(reviews);
  const breakdownTotal = reviews.length;

  return (
    <MotionSection id="reviews" className="scroll-mt-24">
      <div className="flex flex-col gap-6 border-t border-border pt-8 sm:flex-row sm:gap-10">
        {/* Summary */}
        <div className="sm:w-56 sm:shrink-0">
          <h2 className="font-display text-xl font-bold">Customer Reviews</h2>
          <div className="mt-3 flex items-end gap-3">
            <span className="font-display text-5xl font-bold leading-none">
              {rating.toFixed(1)}
            </span>
            <div className="pb-1">
              <RatingStars rating={rating} size={16} />
              <p className="mt-1 text-xs text-muted-foreground">{reviewCount} reviews</p>
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            {counts.map((count, i) => {
              const stars = 5 - i;
              const pct = breakdownTotal > 0 ? (count / breakdownTotal) * 100 : 0;
              return (
                <div key={stars} className="flex items-center gap-2 text-xs">
                  <span className="w-3 text-muted-foreground">{stars}</span>
                  <span aria-hidden className="text-amber-400">★</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                    <span
                      className="block h-full rounded-full bg-amber-400"
                      style={{ width: `${pct}%` }}
                    />
                  </span>
                  <span className="w-7 text-right text-muted-foreground">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* List */}
        <div className="min-w-0 flex-1 space-y-5">
          {!result.ok ? (
            <div
              role="alert"
              className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive"
            >
              We couldn&apos;t load reviews right now. {result.error}
            </div>
          ) : reviews.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-10 text-center">
              <MessageSquare className="h-8 w-8 text-muted-foreground" aria-hidden />
              <p className="mt-3 font-display text-sm font-semibold">No reviews yet</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Verified buyers can share their experience after purchasing this product.
              </p>
            </div>
          ) : (
            reviews.map((review) => {
              const author = review.buyer?.name || "PixelMart buyer";
              return (
                <article
                  key={review.id}
                  className="rounded-2xl border border-border/70 bg-card p-5 shadow-card"
                >
                  <div className="flex items-start gap-3">
                    <Avatar initials={initialsOf(author)} tone={toneOf(review.buyerId || author)} />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold">
                        {author}
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-mint">
                          <BadgeCheck className="h-3.5 w-3.5" />
                          Verified buyer
                        </span>
                      </p>
                      {review.createdAt && (
                        <p className="text-xs text-muted-foreground">{formatDate(review.createdAt)}</p>
                      )}
                    </div>
                    <RatingStars rating={review.rating} size={14} />
                  </div>
                  {review.title && (
                    <h3 className="mt-3 font-display text-sm font-semibold">{review.title}</h3>
                  )}
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {review.comment}
                  </p>
                  {review.reply?.text && (
                    <div className="mt-3 rounded-xl border border-border/70 bg-muted/40 p-3 text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">Creator reply: </span>
                      {review.reply.text}
                    </div>
                  )}
                  <button
                    type="button"
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    Helpful
                  </button>
                </article>
              );
            })
          )}

          <ReviewForm productId={productId} />
        </div>
      </div>
    </MotionSection>
  );
}
