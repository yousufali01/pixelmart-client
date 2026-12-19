"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  RotateCcw,
  SearchX,
  Sparkles,
  Wand2,
} from "lucide-react";

import { ProductThumb } from "@/components/product/ProductArt";
import { RatingStars } from "@/components/product/RatingStars";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, apiRequest } from "@/lib/dashboard-api";
import { formatPrice } from "@/lib/format";
import { normalizeProduct } from "@/lib/product-normalize";
import { cn } from "@/lib/utils";
import type { ApiPublicProduct, Product } from "@/lib/types";

const PRESET_PROMPTS = [
  "A Next.js SaaS starter with Stripe",
  "Figma dashboard UI kit",
  "3D icons for a finance app",
];

/** Mirrors the backend validator (recommendValidators.aiRecommendQuerySchema). */
const MIN_QUERY = 2;
const MAX_QUERY = 300;
const RESULT_LIMIT = 6;
const CLIENT_TIMEOUT_MS = 25_000;

interface Match {
  product: Product;
  reason: string;
}

/** GET /recommendations/ai → data: { strategy, query, fallbackUsed, aiUsed?, items[] }. */
interface AiRecommendationResponse {
  strategy?: string;
  query?: string;
  fallbackUsed?: boolean;
  aiUsed?: boolean;
  /** One-line model summary; '' when none. */
  summary?: string;
  items?: (Partial<ApiPublicProduct> & { reason?: string })[];
  /** Older shapes, accepted defensively. */
  recommendations?: unknown[];
}

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | {
      kind: "done";
      matches: Match[];
      source: "ai" | "keyword" | "fallback";
      query: string;
      summary: string;
    }
  | { kind: "error"; message: string; retryable: boolean };

function toMatches(data: AiRecommendationResponse | unknown[] | null): Match[] {
  const raw: unknown[] = Array.isArray(data)
    ? data
    : Array.isArray(data?.items)
      ? data.items
      : Array.isArray(data?.recommendations)
        ? data.recommendations
        : [];
  const seen = new Set<string>();
  const out: Match[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    // Either a product with an optional `reason`, or { product, reason }.
    const productRaw = (
      record.product && typeof record.product === "object"
        ? record.product
        : record
    ) as Partial<ApiPublicProduct>;
    if (!productRaw.slug) continue; // can't link to it, so it isn't shown
    const product = normalizeProduct(productRaw);
    const key = product.id ?? product.slug;
    if (seen.has(key)) continue;
    seen.add(key);
    const reason =
      typeof record.reason === "string"
        ? record.reason.trim().slice(0, 160)
        : "";
    out.push({ product, reason });
  }
  return out.slice(0, RESULT_LIMIT);
}

function errorFor(err: unknown): { message: string; retryable: boolean } {
  if (err instanceof DOMException && err.name === "TimeoutError") {
    return {
      message: "The AI finder took too long to answer. Please try again.",
      retryable: true,
    };
  }
  if (err instanceof ApiError) {
    if (err.status === 429) {
      return {
        message:
          "You're sending requests too quickly. Please wait a minute and try again.",
        retryable: true,
      };
    }
    if (err.status === 400)
      return {
        message: err.message || "Please rephrase your request.",
        retryable: false,
      };
    if (err.status === 404)
      return {
        message: "The AI finder isn't available on this server.",
        retryable: false,
      };
  }
  return {
    message:
      "We couldn't reach the AI finder right now. Please try again in a moment.",
    retryable: true,
  };
}

export function AIAssetFinder() {
  const [prompt, setPrompt] = React.useState("");
  const [status, setStatus] = React.useState<Status>({ kind: "idle" });
  const [lastQuery, setLastQuery] = React.useState("");
  const [inputError, setInputError] = React.useState<string | null>(null);
  const inflight = React.useRef<AbortController | null>(null);
  const reduce = useReducedMotion();
  const loading = status.kind === "loading";

  React.useEffect(() => () => inflight.current?.abort(), []);

  const run = async (value: string) => {
    const trimmed = value.trim().replace(/\s+/g, " ");
    if (trimmed.length < MIN_QUERY) {
      setInputError(
        `Describe what you need in at least ${MIN_QUERY} characters.`,
      );
      return;
    }
    if (trimmed.length > MAX_QUERY) {
      setInputError(`Keep it under ${MAX_QUERY} characters.`);
      return;
    }
    setInputError(null);
    setPrompt(value);
    setLastQuery(trimmed);

    // Only the latest request may update the results.
    inflight.current?.abort();
    const controller = new AbortController();
    inflight.current = controller;
    const timeout = AbortSignal.timeout(CLIENT_TIMEOUT_MS);
    const signal = AbortSignal.any
      ? AbortSignal.any([controller.signal, timeout])
      : controller.signal;

    setStatus({ kind: "loading" });
    try {
      const params = new URLSearchParams({
        query: trimmed,
        limit: String(RESULT_LIMIT),
      });
      const res = await apiRequest<AiRecommendationResponse>(
        `/recommendations/ai?${params}`,
        { signal },
      );
      if (controller.signal.aborted) return;
      const data = res.data ?? null;
      const aiUsed =
        data?.aiUsed ??
        (Boolean(data?.strategy) &&
          data?.strategy !== "keyword" &&
          !data?.fallbackUsed);
      setStatus({
        kind: "done",
        matches: toMatches(data),
        source: aiUsed ? "ai" : data?.fallbackUsed ? "fallback" : "keyword",
        query: trimmed,
        summary:
          aiUsed && typeof data?.summary === "string"
            ? data.summary.trim().slice(0, 240)
            : "",
      });
    } catch (err) {
      if (controller.signal.aborted) return; // superseded by a newer request
      setStatus({
        kind: "error",
        ...errorFor(
          timeout.aborted ? new DOMException("timeout", "TimeoutError") : err,
        ),
      });
    } finally {
      if (inflight.current === controller) inflight.current = null;
    }
  };

  const sourceNote =
    status.kind === "done"
      ? status.source === "ai"
        ? "Ranked by AI from approved PixelMart products."
        : status.source === "fallback"
          ? "AI ranking is unavailable right now, so these are keyword matches from approved products."
          : "Keyword matches from approved PixelMart products."
      : "";

  return (
    <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-card p-6 shadow-card [overflow:clip] sm:p-8">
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
            Our AI recommends matching PixelMart assets — UI kits, starters, and
            3D packs picked for your project.
          </p>
        </div>

        <div className="min-w-0 flex-1">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run(prompt);
            }}
            className="flex flex-col gap-2.5 rounded-2xl border border-border bg-background p-2.5 shadow-sm focus-within:ring-2 focus-within:ring-ring sm:flex-row"
          >
            <textarea
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (inputError) setInputError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void run(prompt);
                }
              }}
              rows={2}
              maxLength={MAX_QUERY}
              placeholder="e.g. I'm building a fintech dashboard and need a Next.js admin template…"
              aria-label="Describe your project"
              aria-invalid={Boolean(inputError)}
              aria-describedby={
                inputError ? "ai-finder-input-error" : undefined
              }
              className="min-h-[64px] w-full resize-none bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-medium text-primary-foreground shadow-[0_8px_20px_-8px_hsl(var(--primary)/0.7)] transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-60 sm:self-end"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {loading ? "Thinking…" : "Ask AI"}
            </button>
          </form>
          {inputError && (
            <p
              id="ai-finder-input-error"
              className="mt-2 text-xs text-destructive"
            >
              {inputError}
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            {PRESET_PROMPTS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => void run(preset)}
                disabled={loading}
                className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition-all hover:border-primary/40 hover:bg-primary/5 hover:text-primary disabled:opacity-50"
              >
                {preset}
              </button>
            ))}
          </div>

          {/* Results */}
          <div
            className="mt-5 min-h-[76px]"
            aria-live="polite"
            aria-busy={loading}
          >
            <AnimatePresence mode="wait">
              {loading && (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  className="space-y-3"
                >
                  <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Finding assets that fit “{lastQuery}”…
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="flex items-center gap-3 rounded-xl border border-border/70 p-3"
                      >
                        <Skeleton className="h-12 w-12 shrink-0" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-3.5 w-4/5" />
                          <Skeleton className="h-3 w-2/5" />
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {status.kind === "done" && status.matches.length > 0 && (
                <motion.div
                  key={`results-${status.query}`}
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.35 }}
                  className="space-y-3"
                >
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-mint">
                    <Sparkles className="h-3.5 w-3.5" />
                    {status.matches.length}{" "}
                    {status.matches.length === 1
                      ? "recommendation"
                      : "recommendations"}
                  </p>
                  {status.summary && (
                    <p className="text-sm text-muted-foreground">
                      {status.summary}
                    </p>
                  )}
                  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {status.matches.map(({ product, reason }) => (
                      <li key={product.id ?? product.slug} className="min-w-0">
                        <Link
                          href={`/product/${product.slug}`}
                          title={reason || product.title}
                          className="group flex items-center gap-3 rounded-xl border border-border/70 bg-background p-3 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card"
                        >
                          <ProductThumb
                            category={product.category}
                            imageUrl={product.thumbnailUrl}
                            alt={product.title}
                            className="h-12 w-12 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold transition-colors group-hover:text-primary">
                              {product.title}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {reason || product.creator}
                            </p>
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
                  <p className={cn("text-[11px] text-muted-foreground")}>
                    {sourceNote}
                  </p>
                </motion.div>
              )}

              {status.kind === "done" && status.matches.length === 0 && (
                <motion.div
                  key={`empty-${status.query}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground"
                >
                  <SearchX className="h-5 w-5" aria-hidden />
                  <p>
                    No approved products fit “{status.query}” yet. Try
                    describing it differently, or{" "}
                    <Link
                      href={`/explore?q=${encodeURIComponent(status.query.slice(0, 120))}`}
                      className="font-medium text-primary hover:underline"
                    >
                      search the catalog
                    </Link>
                    .
                  </p>
                </motion.div>
              )}

              {status.kind === "error" && (
                <motion.div
                  key="error"
                  role="alert"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  className="flex flex-col items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-5 text-center text-sm text-destructive"
                >
                  <AlertCircle className="h-5 w-5" aria-hidden />
                  <p>{status.message}</p>
                  {status.retryable && (
                    <button
                      type="button"
                      onClick={() => void run(lastQuery)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/30 bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:border-primary/40 hover:text-primary"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Try again
                    </button>
                  )}
                </motion.div>
              )}

              {status.kind === "idle" && (
                <motion.p
                  key="idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground"
                >
                  Ask anything — “a portfolio template with dark mode”, “3D
                  icons for a fintech app”…
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
