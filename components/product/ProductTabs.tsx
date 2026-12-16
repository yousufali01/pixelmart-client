"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Check, FileBox, ShieldCheck } from "lucide-react";

import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/types";

const TABS = ["Overview", "What's included", "Files & license"] as const;

export function ProductTabs({ product }: { product: Product }) {
  const [active, setActive] = React.useState<(typeof TABS)[number]>("Overview");

  return (
    <div>
      <div role="tablist" aria-label="Product information" className="flex gap-1 border-b border-border">
        {TABS.map((tab) => (
          <button
            key={tab}
            role="tab"
            aria-selected={active === tab}
            onClick={() => setActive(tab)}
            className={cn(
              "relative px-4 py-3 text-sm font-medium transition-colors",
              active === tab ? "text-primary" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tab}
            {active === tab && (
              <motion.span
                layoutId="product-tab"
                className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary"
              />
            )}
          </button>
        ))}
      </div>

      <motion.div
        key={active}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="pt-6"
      >
        {active === "Overview" && (
          <div className="space-y-4">
            {product.description.map((paragraph, i) => (
              <p key={i} className="leading-relaxed text-muted-foreground">
                {paragraph}
              </p>
            ))}
            <div className="flex flex-wrap gap-2 pt-1">
              {product.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {active === "What's included" && (
          <ul className="grid gap-3 sm:grid-cols-2">
            {product.includes.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mint/15 text-[hsl(var(--mint-strong))] dark:text-mint">
                  <Check className="h-3 w-3" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        )}

        {active === "Files & license" && (
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-muted-foreground">Formats</dt>
              <dd className="mt-0.5 font-semibold">{product.formats.join(", ")}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">File size</dt>
              <dd className="mt-0.5 font-semibold">{product.fileSize}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">License</dt>
              <dd className="mt-0.5 flex items-center gap-1.5 font-semibold">
                <ShieldCheck className="h-4 w-4 text-mint" />
                {product.license}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Version</dt>
              <dd className="mt-0.5 font-semibold">{product.version}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Last updated</dt>
              <dd className="mt-0.5 font-semibold">{product.updatedAt}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Delivery</dt>
              <dd className="mt-0.5 flex items-center gap-1.5 font-semibold">
                <FileBox className="h-4 w-4 text-primary" />
                Instant download
              </dd>
            </div>
            <div className="col-span-2 sm:col-span-3">
              <dt className="text-muted-foreground">Estimated value</dt>
              <dd className="mt-0.5 font-semibold">
                {formatPrice(product.price)} one-time · free updates
              </dd>
            </div>
          </dl>
        )}
      </motion.div>
    </div>
  );
}
