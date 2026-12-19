"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";

import { ProductArt } from "@/components/product/ProductArt";
import { cn } from "@/lib/utils";

const SHOTS: { label: string; gradient: string }[] = [
  { label: "Hero", gradient: "" },
  {
    label: "Dark",
    gradient: "from-[#10152B] via-[#4C3BA8] to-[#7057FF]",
  },
  {
    label: "Mobile",
    gradient: "from-[#18B88A] via-[#129875] to-[#10152B]",
  },
  {
    label: "Light",
    gradient: "from-[#8B76FF] via-[#7057FF] to-[#18B88A]",
  },
];

export function ProductGallery({
  category,
  title,
  images = [],
}: {
  category: string;
  title: string;
  images?: string[];
}) {
  const [active, setActive] = React.useState(0);
  const shot = SHOTS[active];
  const activeImage = images[active] ?? images[0];

  return (
    <div>
      <AnimatePresence mode="wait">
        <motion.div
          key={active}
          initial={{ opacity: 0.4, scale: 0.99 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0.4 }}
          transition={{ duration: 0.25 }}
          className="overflow-hidden rounded-2xl border border-border/70 shadow-card"
        >
          <ProductArt
            category={category}
            imageUrl={activeImage}
            alt={`${title} preview`}
            label={shot.label}
            shape="block"
            className={cn("rounded-none aspect-[16/10]", shot.gradient)}
          />
        </motion.div>
      </AnimatePresence>

      <div className="mt-3 grid grid-cols-4 gap-3">
        {SHOTS.map((thumb, i) => (
          <button
            key={thumb.label}
            type="button"
            onClick={() => setActive(i)}
            aria-label={`View ${thumb.label} preview`}
            aria-pressed={i === active}
            className={cn(
              "overflow-hidden rounded-xl border-2 transition-all",
              i === active
                ? "border-primary shadow-[0_8px_20px_-12px_hsl(var(--primary)/0.8)]"
                : "border-transparent opacity-70 hover:opacity-100"
            )}
          >
            <ProductArt
              category={category}
              imageUrl={images[i] ?? images[0]}
              alt={`${title} preview ${i + 1}`}
              shape="block"
              className={cn("rounded-none aspect-[16/10] !h-full", thumb.gradient)}
              iconClassName="!h-8 !w-8"
            />
          </button>
        ))}
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        Preview: {title} — {shot.label} variation
      </p>
    </div>
  );
}
