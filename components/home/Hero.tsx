"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";

import { ProductArt } from "@/components/product/ProductArt";
import { RatingStars } from "@/components/product/RatingStars";
import { HERO_CHIPS } from "@/lib/data";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";

export function Hero({ spotlight }: { spotlight?: Product }) {
  const reduce = useReducedMotion();
  const float = (delay: number) =>
    reduce
      ? {}
      : {
          animate: { y: [0, -10, 0] },
          transition: {
            duration: 5,
            repeat: Infinity,
            delay,
            ease: "easeInOut" as const,
          },
        };
  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 20 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.6,
            delay,
            ease: [0.22, 1, 0.36, 1] as const,
          },
        };

  const hasDiscount =
    spotlight?.originalPrice != null &&
    spotlight.originalPrice > spotlight.price;

  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 [background:radial-gradient(55%_55%_at_50%_0%,hsl(var(--primary)/0.16),transparent_70%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-40 -z-10 h-72 w-72 rounded-full bg-mint/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 top-10 -z-10 h-80 w-80 rounded-full bg-primary/10 blur-3xl"
      />

      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pb-24 lg:pt-20">
        {/* Copy */}
        <div>
          <motion.span
            {...rise(0)}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-muted-foreground shadow-sm"
          >
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-mint" />
            {HERO_CHIPS[0]} · {HERO_CHIPS[2]} · {HERO_CHIPS[3]}
          </motion.span>

          <motion.h1
            {...rise(0.08)}
            className="mt-5 font-display text-4xl font-bold leading-[1.06] tracking-tight text-balance sm:text-5xl xl:text-6xl"
          >
            Ship Faster with{" "}
            <span className="gradient-violet-navy-text">
              Premium Digital Products
            </span>
          </motion.h1>

          <motion.p
            {...rise(0.16)}
            className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
          >
            Discover verified UI kits, Next.js templates, 3D assets, and design
            systems crafted by independent creators.
          </motion.p>

          {/* Search */}
          <motion.form
            {...rise(0.24)}
            action="/explore"
            method="GET"
            role="search"
            className="mt-7 max-w-xl"
          >
            <div className="flex items-center gap-2 rounded-2xl border border-border bg-card p-1.5 shadow-card focus-within:ring-2 focus-within:ring-ring">
              <Search
                className="ml-3 h-4 w-4 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <input
                type="search"
                name="q"
                placeholder="Search UI kits, templates, 3D icons…"
                aria-label="Search products"
                className="h-10 w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground shadow-[0_8px_20px_-8px_hsl(var(--primary)/0.7)] transition-all hover:bg-primary/90 active:scale-[0.98]"
              >
                Search
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.form>

          {/* CTAs */}
          <motion.div
            {...rise(0.3)}
            className="mt-5 flex flex-wrap items-center gap-3"
          >
            <Link
              href="/explore"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-navy px-5 text-sm font-semibold text-white shadow-lg transition-all hover:bg-navy/90 active:scale-[0.98] dark:bg-primary dark:text-primary-foreground"
            >
              Explore Products
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/become-seller"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-semibold transition-all hover:border-primary/40 hover:bg-primary/5 hover:text-primary active:scale-[0.98]"
            >
              <Sparkles className="h-4 w-4" />
              Start Selling
            </Link>
          </motion.div>

          {/* Chips */}
          <div className="mt-5 flex flex-wrap gap-2">
            {HERO_CHIPS.map((chip) => (
              <Link
                key={chip}
                href={`/explore?q=${encodeURIComponent(chip.split(" ")[0])}`}
                className="rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-all hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
              >
                {chip}
              </Link>
            ))}
          </div>

          {/* Spotlight-derived stats (only when a live product is available) */}
          {spotlight && (
          <dl className="mt-9 flex flex-wrap gap-x-10 gap-y-5">
            <div>
              <dt className="order-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Downloads
              </dt>
              <dd className="font-display text-2xl font-bold sm:text-3xl">
                {spotlight.sales.toLocaleString()}+
              </dd>
            </div>
            <div>
              <dt className="order-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Avg. rating
              </dt>
              <dd className="font-display text-2xl font-bold sm:text-3xl">
                {spotlight.rating.toFixed(1)}
              </dd>
            </div>
            <div>
              <dt className="order-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Buyer reviews
              </dt>
              <dd className="font-display text-2xl font-bold sm:text-3xl">
                {spotlight.reviews.toLocaleString()}
              </dd>
            </div>
          </dl>
          )}
        </div>

        {/* Product showcase (only when a live product is available) */}
        {spotlight && (
        <div className="relative mx-auto w-full max-w-md pb-6 sm:max-w-lg lg:block">
          <motion.div
            {...(reduce
              ? {}
              : {
                  initial: { opacity: 0, y: 24 },
                  animate: { opacity: 1, y: 0 },
                  transition: {
                    duration: 0.7,
                    ease: [0.22, 1, 0.36, 1] as const,
                  },
                })}
            className="rotate-[-2deg] transition-transform duration-300 hover:rotate-0"
          >
            <Link
              href={`/product/${spotlight.slug}`}
              className="group block overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[0_30px_60px_-24px_rgba(16,21,43,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ProductArt
                category={spotlight.category}
                imageUrl={spotlight.thumbnailUrl}
                alt={spotlight.title}
                label={spotlight.featured ? "Featured" : undefined}
                shape="block"
                className="rounded-b-none"
              />
              <div className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-semibold">
                      {spotlight.title}
                    </p>
                    <p className="mt-0.5 truncate text-sm text-muted-foreground">
                      {spotlight.creator}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="font-display text-xl font-bold text-primary">
                      {formatPrice(spotlight.price)}
                    </span>
                    {hasDiscount && (
                      <span className="block text-xs text-muted-foreground line-through">
                        {formatPrice(spotlight.originalPrice!)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="rounded-full bg-secondary px-2.5 py-1 font-medium">
                    v{spotlight.version}
                  </span>
                  {spotlight.formats.slice(0, 3).map((format) => (
                    <span
                      key={format}
                      className="rounded-full bg-secondary px-2.5 py-1 font-medium"
                    >
                      {format}
                    </span>
                  ))}
                </div>
              </div>
            </Link>
          </motion.div>

          {/* floating: verified */}
          <motion.div
            {...float(0.4)}
            className="absolute -left-3 top-8 flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 shadow-xl sm:-left-6 sm:top-10"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-mint/15 text-[hsl(var(--mint-strong))] dark:text-mint">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <span className="text-sm font-semibold leading-tight">
              Admin verified
              <span className="block text-xs font-normal text-muted-foreground">
                every product reviewed
              </span>
            </span>
          </motion.div>

          {/* floating: rating */}
          <motion.div
            {...float(1.2)}
            className="absolute -right-2 top-24 rounded-2xl border border-border bg-card px-4 py-3 shadow-xl sm:-right-4"
          >
            <RatingStars rating={spotlight.rating} size={15} />
            <p className="mt-1 text-sm font-semibold">
              {spotlight.rating.toFixed(1)} average
              <span className="block text-xs font-normal text-muted-foreground">
                from {spotlight.reviews} reviews
              </span>
            </p>
          </motion.div>

          {/* floating: sales */}
          <motion.div
            {...float(2)}
            className="absolute -bottom-5 -left-1 flex items-center gap-2.5 rounded-2xl bg-navy px-4 py-3 text-white shadow-xl sm:-left-2 sm:bottom-6"
          >
            <TrendingUp className="h-5 w-5 text-mint" />
            <span className="text-sm font-semibold leading-tight">
              {spotlight.sales.toLocaleString()}+ downloads
              <span className="block text-xs font-normal text-white/60">
                90% creator revenue on every sale
              </span>
            </span>
          </motion.div>
        </div>
        )}
      </div>
    </section>
  );
}
