"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Loader2, Search, Sparkles, Wand2 } from "lucide-react";

import { ProductThumb } from "@/components/product/ProductArt";
import { RatingStars } from "@/components/product/RatingStars";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/types";

const PRESET_PROMPTS = [
  "A Next.js SaaS starter with Stripe",
  "Figma dashboard UI kit",
  "3D icons for a finance app",
];

interface Match {
  product: Product;
  reason: string;
}

function matchProducts(prompt: string, products: Product[]): Match[] {
  const terms = prompt.toLowerCase().split(/\s+/).filter((t) => t.length > 2);
  const scored = products
    .map((product) => {
      const haystack = [
        product.title,
        product.subtitle,
        product.category,
        product.tags.join(" "),
      ]
        .join(" ")
        .toLowerCase();
      const matched = terms.filter((t) => haystack.includes(t));
      return { product, matched };
    })
    .filter(({ matched }) => matched.length > 0)
    .sort((a, b) => b.matched.length - a.matched.length);

  if (scored.length > 0) {
    return scored.slice(0, 3).map(({ product, matched }) => ({
      product,
      reason: `Matched: ${matched.slice(0, 3).join(", ")}`,
    }));
  }
  // graceful fallback → top sellers
  return [...products]
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 3)
    .map((product) => ({ product, reason: "Popular pick" }));
}

export function AIAssetFinder({ products }: { products: Product[] }) {
  const [prompt, setPrompt] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [matches, setMatches] = React.useState<Match[] | null>(null);
  const [sourceNote, setSourceNote] = React.useState<string>("AI recommendations powered by PixelMart API.");
  const reduce = useReducedMotion();

  const run = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setPrompt(value);
    setLoading(true);
    setMatches(null);
    try {
      const res = await fetch(
        `/api/v1/recommendations/ai?query=${encodeURIComponent(trimmed)}&limit=3`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const json = await res.json();
        const rawItems = Array.isArray(json?.data?.recommendations)
          ? json.data.recommendations
          : Array.isArray(json?.data)
            ? json.data
            : [];
        if (rawItems.length > 0) {
          const mapped: Match[] = rawItems.slice(0, 3).map((item: Record<string, unknown>) => {
            const p = (item.product as Record<string, unknown> | undefined) ?? item;
            const ratingObj = p.rating as { avg?: number; count?: number } | undefined;
            const statsObj = p.stats as { salesCount?: number } | undefined;
            const prod: Product = {
              id: p.id || p._id ? String(p.id || p._id) : undefined,
              slug: String(p.slug || ""),
              title: String(p.title || "Digital Asset"),
              subtitle: String(p.description || "").slice(0, 90),
              description: [String(p.description || "")],
              category: (String(p.category || "ui-kits") as Product["category"]),
              price: p.salePrice != null ? Number(p.salePrice) : Number(p.price ?? 0),
              rating: ratingObj ? Number(ratingObj.avg ?? 5) : Number(p.rating ?? 5),
              reviews: ratingObj ? Number(ratingObj.count ?? 0) : 0,
              sales: statsObj ? Number(statsObj.salesCount ?? 0) : 0,
              version: String(p.version || "1.0.0"),
              updatedAt: String(p.updatedAt || ""),
              fileSize: "Archive",
              formats: ["ZIP"],
              license: "Commercial",
              creator: "PixelMart Creator",
              tags: Array.isArray(p.tags) ? p.tags.map(String) : [],
              includes: [],
            };
            return {
              product: prod,
              reason: String(item.reason || item.why || "AI matched"),
            };
          });
          setMatches(mapped);
          setSourceNote("Matched live from PixelMart MongoDB catalog.");
          setLoading(false);
          return;
        }
      }
    } catch {
      // Fall back to local catalog match if API request fails
    }
    setMatches(matchProducts(trimmed, products));
    setSourceNote("Matched from catalog keywords.");
    setLoading(false);
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-card p-6 shadow-card sm:p-8">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-primary/10 blur-3xl"
      />

      <div className="relative flex flex-col gap-5 md:flex-row md:items-start md:gap-8">
        <div className="md:w-[38%]">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <Wand2 className="h-3.5 w-3.5" />
            AI Asset Finder
          </span>
          <h2 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Describe what you&apos;re building
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Our AI recommends matching PixelMart assets — UI kits, starters, and 3D packs picked
            for your project.
          </p>
        </div>

        <div className="flex-1">
          <div className="flex flex-col gap-2.5 rounded-2xl border border-border bg-background p-2.5 shadow-sm focus-within:ring-2 focus-within:ring-ring sm:flex-row">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  run(prompt);
                }
              }}
              rows={2}
              placeholder="e.g. I'm building a fintech dashboard and need a Next.js admin template…"
              aria-label="Describe your project"
              className="min-h-[64px] w-full resize-none bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-muted-foreground"
            />
            <button
              type="button"
              onClick={() => run(prompt)}
              disabled={loading || !prompt.trim()}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-medium text-primary-foreground shadow-[0_8px_20px_-8px_hsl(var(--primary)/0.7)] transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-60 sm:self-end"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Ask AI
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {PRESET_PROMPTS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => run(preset)}
                disabled={loading}
                className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition-all hover:border-primary/40 hover:bg-primary/5 hover:text-primary disabled:opacity-50"
              >
                {preset}
              </button>
            ))}
          </div>

          {/* Results */}
          <div className="mt-5 min-h-[76px]">
            <AnimatePresence mode="wait">
              {loading && (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="grid grid-cols-1 gap-3 sm:grid-cols-3"
                >
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="flex items-center gap-3 rounded-xl border border-border/70 p-3">
                      <Skeleton className="h-12 w-12 shrink-0" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-3.5 w-4/5" />
                        <Skeleton className="h-3 w-2/5" />
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}

              {!loading && matches && (
                <motion.div
                  key="results"
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="space-y-3"
                >
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-mint">
                    <Sparkles className="h-3.5 w-3.5" />
                    {matches.length} recommendations
                  </p>
                  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {matches.map(({ product, reason }) => (
                      <li key={product.slug}>
                        <Link
                          href={`/product/${product.slug}`}
                          className="group flex items-center gap-3 rounded-xl border border-border/70 bg-background p-3 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card"
                        >
                          <ProductThumb
                            category={product.category}
                            className="h-12 w-12 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold transition-colors group-hover:text-primary">
                              {product.title}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">{reason}</p>
                            <div className="mt-0.5 flex items-center gap-2">
                              <RatingStars rating={product.rating} size={11} />
                              <span className="text-xs font-semibold">
                                {formatPrice(product.price)}
                              </span>
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <p className={cn("text-[11px] text-muted-foreground")}>{sourceNote}</p>
                </motion.div>
              )}

              {!loading && !matches && (
                <motion.p
                  key="idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground"
                >
                  Ask anything — “a portfolio template with dark mode”, “3D icons for a fintech
                  app”…
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
