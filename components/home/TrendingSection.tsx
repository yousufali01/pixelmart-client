import { Flame } from "lucide-react";

import { TrendingCard } from "@/components/product/TrendingCard";
import { MotionSection } from "@/components/shared/MotionSection";
import { SectionHeading } from "@/components/shared/SectionHeading";
import type { Product } from "@/lib/types";

export function TrendingSection({ products }: { products: Product[] }) {
  return (
    <MotionSection>
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Trending now"
          title="Popular this week"
          description="Most popular assets based on verified sales."
          align="left"
          action={
            <span className="inline-flex items-center gap-1.5 rounded-full bg-mint/15 px-3 py-1.5 text-xs font-semibold text-[hsl(var(--mint-strong))] dark:text-mint">
              <Flame className="h-3.5 w-3.5" />
              Live sales data
            </span>
          }
        />
      </div>

      <div className="scrollbar-none flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 pt-3 sm:px-6 lg:px-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))]">
        {products.map((product, i) => (
          <TrendingCard key={product.slug} product={product} rank={i + 1} />
        ))}
        <span aria-hidden className="w-2 shrink-0" />
      </div>
    </MotionSection>
  );
}
