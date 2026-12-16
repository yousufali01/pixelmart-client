"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";

import { Avatar } from "@/components/product/Avatar";
import { RatingStars } from "@/components/product/RatingStars";
import { MotionSection } from "@/components/shared/MotionSection";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { TESTIMONIALS } from "@/lib/data";
import { cn } from "@/lib/utils";

export function Testimonials() {
  const scrollerRef = React.useRef<HTMLDivElement>(null);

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
          }
        />
      </div>

      <div
        ref={scrollerRef}
        className="scrollbar-none flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 sm:px-6 lg:px-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))]"
      >
        {TESTIMONIALS.map((item) => (
          <figure
            key={item.name}
            className="flex w-[320px] shrink-0 snap-start flex-col gap-4 rounded-2xl border border-border/70 bg-card p-6 shadow-card sm:w-[380px]"
          >
            <Quote className="h-7 w-7 text-primary/40" aria-hidden />
            <blockquote className="flex-1 text-sm leading-relaxed text-foreground/90">
              “{item.quote}”
            </blockquote>
            <figcaption className="flex items-center gap-3 border-t border-border/70 pt-4">
              <Avatar initials={item.initials} tone={item.tone} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{item.name}</p>
                <p className="truncate text-xs text-muted-foreground">{item.role}</p>
              </div>
              <RatingStars rating={item.rating} size={13} />
            </figcaption>
          </figure>
        ))}
        <span aria-hidden className="w-2 shrink-0" />
      </div>
    </MotionSection>
  );
}
