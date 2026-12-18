"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Package, Quote } from "lucide-react";

import { RatingStars } from "@/components/product/RatingStars";
import { MotionSection } from "@/components/shared/MotionSection";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { EmptyState, ErrorState } from "@/components/shared/States";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, extractArray } from "@/lib/dashboard-api";
import type { RecentReview } from "@/lib/types";

const LIMIT = 6;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function Testimonials() {
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [reviews, setReviews] = React.useState<RecentReview[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [reloadKey, setReloadKey] = React.useState(0);

  React.useEffect(() => {
    let active = true;

    async function load() {
      setReviews(null);
      setError(null);
      try {
        const res = await apiRequest<RecentReview[] | { items?: RecentReview[] }>(
          `/reviews/recent?limit=${LIMIT}`
        );
        const list = extractArray<RecentReview>(res.data).slice(0, LIMIT);
        if (active) setReviews(list);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load reviews");
        }
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const loading = reviews === null && error === null;

  const scrollBy = (direction: 1 | -1) => {
    scrollerRef.current?.scrollBy({
      left: direction * (scrollerRef.current.clientWidth * 0.8),
      behavior: "smooth",
    });
  };

  return (
    <MotionSection>
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Verified reviews"
          title="Loved by builders"
          description="Reviews from verified purchases — the kind you can only leave after a real order."
          align="left"
          action={
            reviews && reviews.length > 0 ? (
              <div className="hidden gap-2 sm:flex">
                <button
                  type="button"
                  onClick={() => scrollBy(-1)}
                  aria-label="Previous reviews"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground shadow-sm transition-all hover:border-primary/40 hover:text-primary"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollBy(1)}
                  aria-label="Next reviews"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground shadow-sm transition-all hover:border-primary/40 hover:text-primary"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            ) : undefined
          }
        />
      </div>

      {loading && (
        <div
          className="scrollbar-none flex gap-5 overflow-x-hidden px-4 pb-4 sm:px-6 lg:px-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))]"
          aria-busy="true"
          aria-label="Loading reviews"
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="flex w-[320px] shrink-0 flex-col gap-4 rounded-2xl border border-border/70 bg-card p-6 shadow-card sm:w-[380px]"
            >
              <Skeleton className="h-7 w-7 rounded-lg" />
              <div className="space-y-2">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-11/12" />
                <Skeleton className="h-3 w-2/3" />
              </div>
              <div className="flex items-center gap-3 border-t border-border/70 pt-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
          <ErrorState
            title="Couldn't load reviews"
            description={error}
            onRetry={() => setReloadKey((k) => k + 1)}
          />
        </div>
      )}

      {!loading && !error && reviews && reviews.length === 0 && (
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
          <EmptyState
            title="No reviews yet"
            description="Verified buyer reviews will appear here after their first purchases."
          />
        </div>
      )}

      {!loading && !error && reviews && reviews.length > 0 && (
        <div
          ref={scrollerRef}
          className="scrollbar-none flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 sm:px-6 lg:px-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))]"
        >
          {reviews.map((review) => {
            const buyerName = review.buyer?.name || "Verified buyer";
            const buyerImage = review.buyer?.image || "";
            return (
              <motion.figure
                key={review.id}
                whileHover={reduce ? undefined : { y: -4 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="flex w-[320px] shrink-0 snap-start flex-col gap-4 rounded-2xl border border-border/70 bg-card p-6 shadow-card transition-colors hover:border-primary/30 hover:shadow-card-hover sm:w-[380px]"
              >
                <div className="flex items-start justify-between gap-3">
                  <Quote className="h-7 w-7 text-primary/40" aria-hidden />
                  <RatingStars rating={review.rating} size={14} />
                </div>

                <blockquote className="flex-1 text-sm leading-relaxed text-foreground/90">
                  “{review.comment}”
                </blockquote>

                {review.product && (
                  <div className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-background/60 px-3 py-2">
                    {review.product.thumbnailUrl ? (
                      <span className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-border/70 bg-secondary">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={review.product.thumbnailUrl}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </span>
                    ) : (
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Package className="h-4 w-4" aria-hidden />
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Purchased
                      </span>
                      <span className="block truncate text-xs font-semibold">
                        {review.product.title}
                      </span>
                    </span>
                  </div>
                )}

                <figcaption className="flex items-center gap-3 border-t border-border/70 pt-4">
                  {buyerImage ? (
                    <span className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-border/70 bg-secondary">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={buyerImage}
                        alt={buyerName}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </span>
                  ) : (
                    <span
                      aria-hidden
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary"
                    >
                      {initials(buyerName)}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{buyerName}</p>
                    <p className="truncate text-xs text-muted-foreground">Verified buyer</p>
                  </div>
                </figcaption>
              </motion.figure>
            );
          })}
          <span aria-hidden className="w-2 shrink-0" />
        </div>
      )}
    </MotionSection>
  );
}
