import { BadgeCheck, ThumbsUp } from "lucide-react";

import { Avatar } from "@/components/product/Avatar";
import { RatingStars } from "@/components/product/RatingStars";
import { ReviewForm } from "@/components/product/ReviewForm";
import { MotionSection } from "@/components/shared/MotionSection";
import { getProductReviews } from "@/lib/api";
import { formatDate } from "@/lib/format";

function breakdown(rating: number, total: number) {
  const five = Math.round(total * Math.min(0.85, rating / 5 + 0.25));
  const four = Math.round((total - five) * 0.65);
  const three = Math.round((total - five - four) * 0.6);
  const two = Math.round((total - five - four - three) * 0.5);
  const one = Math.max(0, total - five - four - three - two);
  return [five, four, three, two, one];
}

export async function ReviewSection({
  productId,
  slug,
  rating,
  reviewCount,
}: {
  productId?: string;
  slug: string;
  rating: number;
  reviewCount: number;
}) {
  const reviews = await getProductReviews(slug);
  const counts = breakdown(rating, reviewCount);

  return (
    <MotionSection id="reviews" className="scroll-mt-24">
      <div className="flex flex-col gap-6 border-t border-border pt-8 sm:flex-row sm:gap-10">
        {/* Summary */}
        <div className="sm:w-56 sm:shrink-0">
          <h2 className="font-display text-xl font-bold">Customer Reviews</h2>
          <div className="mt-3 flex items-end gap-3">
            <span className="font-display text-5xl font-bold leading-none">{rating}</span>
            <div className="pb-1">
              <RatingStars rating={rating} size={16} />
              <p className="mt-1 text-xs text-muted-foreground">{reviewCount} reviews</p>
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            {counts.map((count, i) => {
              const stars = 5 - i;
              const pct = reviewCount > 0 ? (count / reviewCount) * 100 : 0;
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
          {reviews.map((review) => (
            <article
              key={review.id}
              className="rounded-2xl border border-border/70 bg-card p-5 shadow-card"
            >
              <div className="flex items-start gap-3">
                <Avatar initials={review.initials} tone={review.tone} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold">
                    {review.author}
                    {review.verified && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-mint">
                        <BadgeCheck className="h-3.5 w-3.5" />
                        Verified buyer
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">{formatDate(review.date)}</p>
                </div>
                <RatingStars rating={review.rating} size={14} />
              </div>
              <h3 className="mt-3 font-display text-sm font-semibold">{review.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{review.body}</p>
              <button
                type="button"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                <ThumbsUp className="h-3.5 w-3.5" />
                Helpful
              </button>
            </article>
          ))}

          <ReviewForm productId={productId || slug} />
        </div>
      </div>
    </MotionSection>
  );
}
