"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Search, ShieldCheck, TrendingUp } from "lucide-react";

import { ProductArt } from "@/components/product/ProductArt";
import { RatingStars } from "@/components/product/RatingStars";
import { HERO_CHIPS } from "@/lib/data";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/types";

const STATS = [
  { value: "12.4k+", label: "Digital products" },
  { value: "3.2k+", label: "Verified creators" },
  { value: "48k+", label: "Happy downloads" },
];

export function Hero({ spotlight }: { spotlight: Product }) {
  const reduce = useReducedMotion();
  const float = (delay: number) =>
    reduce
      ? {}
      : {
          animate: { y: [0, -10, 0] },
          transition: { duration: 5, repeat: Infinity, delay, ease: "easeInOut" as const },
        };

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

      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pb-24 lg:pt-20">
        {/* Copy */}
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-muted-foreground shadow-sm">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-mint" />
            {HERO_CHIPS[0]} · {HERO_CHIPS[2]} · {HERO_CHIPS[3]}
          </span>

          <h1 className="mt-5 font-display text-4xl font-bold leading-[1.06] tracking-tight text-balance sm:text-5xl xl:text-6xl">
            Ship Faster with{" "}
            <span className="gradient-violet-navy-text">Premium Digital Products</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Discover verified UI kits, Next.js templates, 3D assets, and design systems crafted by
            independent creators.
          </p>

          {/* Search */}
          <form action="/explore" method="GET" className="mt-7 max-w-xl">
            <div className="flex items-center gap-2 rounded-2xl border border-border bg-card p-1.5 shadow-card focus-within:ring-2 focus-within:ring-ring">
              <Search className="ml-3 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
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
          </form>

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

          {/* Stats */}
          <dl className="mt-9 flex flex-wrap gap-x-10 gap-y-5">
            {STATS.map((stat) => (
              <div key={stat.label}>
                <dt className="order-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {stat.label}
                </dt>
                <dd className="font-display text-2xl font-bold sm:text-3xl">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Collage */}
        <div className="relative mx-auto hidden w-full max-w-lg lg:block" aria-hidden>
          <motion.div
            {...(reduce ? {} : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } })}
            className="rotate-[-2deg] overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[0_30px_60px_-24px_rgba(16,21,43,0.35)]"
          >
            <ProductArt category={spotlight.category} shape="block" className="rounded-b-none" />
            <div className="flex items-center justify-between p-5">
              <div>
                <p className="font-display text-base font-semibold">{spotlight.title}</p>
                <p className="text-sm text-muted-foreground">{spotlight.subtitle}</p>
              </div>
              <span className="font-display text-xl font-bold text-primary">
                {formatPrice(spotlight.price)}
              </span>
            </div>
          </motion.div>

          {/* floating: verified */}
          <motion.div
            {...float(0.4)}
            className="absolute -left-6 top-10 flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 shadow-xl"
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
            className="absolute -right-4 top-24 rounded-2xl border border-border bg-card px-4 py-3 shadow-xl"
          >
            <RatingStars rating={spotlight.rating} size={15} />
            <p className="mt-1 text-sm font-semibold">
              {spotlight.rating} average
              <span className="block text-xs font-normal text-muted-foreground">
                from {spotlight.reviews} reviews
              </span>
            </p>
          </motion.div>

          {/* floating: revenue */}
          <motion.div
            {...float(2)}
            className="absolute -left-2 bottom-6 flex items-center gap-2.5 rounded-2xl bg-navy px-4 py-3 text-white shadow-xl"
          >
            <TrendingUp className="h-5 w-5 text-mint" />
            <span className="text-sm font-semibold leading-tight">
              90% creator revenue
              <span className="block text-xs font-normal text-white/60">on every sale</span>
            </span>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
