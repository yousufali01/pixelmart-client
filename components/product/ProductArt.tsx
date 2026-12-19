"use client";

import * as React from "react";
import {
  Box,
  Code2,
  LayoutDashboard,
  Palette,
  Rocket,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

import { CategoryIcon } from "@/components/product/CategoryIcon";
import { cn } from "@/lib/utils";
import type { CategoryId } from "@/lib/types";

interface ArtStyle {
  gradient: string;
  icon: LucideIcon;
}

/** Deterministic per-category artwork (no external images needed). */
const ART: Record<CategoryId, ArtStyle> = {
  "ui-kits": { gradient: "from-[#7057FF] via-[#8B76FF] to-[#10152B]", icon: LayoutDashboard },
  "design-systems": { gradient: "from-[#10152B] via-[#4C3BA8] to-[#7057FF]", icon: Palette },
  "code-templates": { gradient: "from-[#18B88A] via-[#129875] to-[#10152B]", icon: Code2 },
  "nextjs-saas": { gradient: "from-[#7057FF] via-[#4C3BA8] to-[#18B88A]", icon: Rocket },
  "3d-icons": { gradient: "from-[#10152B] via-[#7057FF] to-[#A99BFF]", icon: Box },
  illustrations: { gradient: "from-[#8B5CF6] via-[#7057FF] to-[#18B88A]", icon: Sparkles },
};

function artFor(category: string): ArtStyle | undefined {
  return ART[category as CategoryId];
}

interface ProductArtProps {
  category: string;
  imageUrl?: string;
  alt?: string;
  label?: string;
  /** "card" = rounded top only (inside card), "block" = fully rounded standalone */
  shape?: "card" | "block";
  className?: string;
  iconClassName?: string;
}

export function ProductArt({
  category,
  imageUrl,
  alt,
  label,
  shape = "card",
  className,
  iconClassName,
}: ProductArtProps) {
  const { gradient, icon: Icon } = artFor(category) ?? ART["ui-kits"];
  const [failed, setFailed] = React.useState(false);
  const showImage = Boolean(imageUrl) && !failed;

  return (
    <div
      className={cn(
        "relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br",
        gradient,
        shape === "card" ? "rounded-t-2xl" : "rounded-2xl",
        className
      )}
    >
      {showImage ? (
        <img
          src={imageUrl}
          alt={alt || label || "Product preview"}
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <>
          {/* pixel grid */}
          <div
            aria-hidden
            className="absolute inset-0 opacity-[0.18] [background-image:linear-gradient(rgba(255,255,255,0.35)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.35)_1px,transparent_1px)] [background-size:32px_32px]"
          />
          {/* glow */}
          <div
            aria-hidden
            className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/25 blur-2xl"
          />
          {/* floating pixels */}
          <div aria-hidden className="absolute left-4 top-4 flex flex-col gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-white/70" />
            <span className="ml-3 h-2 w-2 rounded-[3px] bg-white/45" />
          </div>
          <span aria-hidden className="absolute bottom-4 right-4 h-3 w-3 rounded-[4px] bg-mint/90" />

          <div className="absolute inset-0 flex items-center justify-center">
            <Icon
              className={cn(
                "h-20 w-20 text-white/95 drop-shadow-[0_10px_24px_rgba(16,21,43,0.45)] sm:h-24 sm:w-24",
                iconClassName
              )}
              strokeWidth={1.4}
              aria-hidden
            />
          </div>
        </>
      )}

      {label && (
        <span className="absolute left-3 top-3 rounded-full bg-black/30 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
          {label}
        </span>
      )}
    </div>
  );
}

/** Small square image for cart / trending rows */
export function ProductThumb({
  category,
  imageUrl,
  alt,
  className,
}: {
  category: string;
  imageUrl?: string;
  alt?: string;
  className?: string;
}) {
  const art = artFor(category);
  const { icon: Icon } = art ?? ART["ui-kits"];
  const [failed, setFailed] = React.useState(false);
  const showImage = Boolean(imageUrl) && !failed;
  return (
    <span
      className={cn(
        "relative inline-flex items-center justify-center overflow-hidden rounded-xl",
        art ? "bg-gradient-to-br " + art.gradient : "bg-primary",
        className ?? "h-16 w-16"
      )}
    >
      {showImage ? (
        <img
          src={imageUrl}
          alt={alt || "Product thumbnail"}
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <Icon className="h-7 w-7 text-white" strokeWidth={1.6} aria-hidden />
      )}
    </span>
  );
}

export { CategoryIcon };
