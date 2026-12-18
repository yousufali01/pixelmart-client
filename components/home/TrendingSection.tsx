import Link from "next/link";
import { ArrowRight, Flame } from "lucide-react";

import { TrendingCard } from "@/components/product/TrendingCard";
import { MotionSection } from "@/components/shared/MotionSection";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Button } from "@/components/ui/button";
import type { Product } from "@/lib/types";

export function TrendingSection({ products }: { products: Product[] }) {
  return (
    <MotionSection className="relative overflow-hidden py-2">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 bg-[radial-gradient(60%_100%_at_50%_0%,hsl(var(--primary)/0.07),transparent_75%)]"
      />

      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Trending now"
          title="Popular this week"
          description="Most popular assets based on verified sales."
          align="left"
          action={
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-mint/15 px-3 py-1.5 text-xs font-semibold text-[hsl(var(--mint-strong))] dark:text-mint">
                <Flame className="h-3.5 w-3.5" />
                Live sales data
              </span>
              <Button asChild variant="outline" size="sm">
                <Link href="/explore">
                  View all products
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          }
        />
      </div>

      {products.length === 0 ? (
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
          <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-14 text-center text-sm text-muted-foreground">
            No trending products yet.{" "}
            <Link href="/explore" className="font-semibold text-primary hover:underline">
              Explore the catalog
            </Link>
          </div>
        </div>
      ) : (
        <div className="scrollbar-none flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-6 pt-4 sm:px-6 lg:px-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))]">
          {products.map((product, i) => (
            <TrendingCard key={product.id ?? product.slug} product={product} rank={i + 1} />
          ))}
          <span aria-hidden className="w-2 shrink-0" />
        </div>
      )}
    </MotionSection>
  );
}
