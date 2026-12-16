import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { CategoryIcon } from "@/components/product/CategoryIcon";
import { MotionSection } from "@/components/shared/MotionSection";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { CATEGORIES, MOCK_PRODUCTS } from "@/lib/data";

export function CategoryGrid() {
  return (
    <MotionSection className="mx-auto w-full max-w-7xl px-4 sm:px-6">
      <SectionHeading
        eyebrow="Browse by category"
        title="Find your next shortcut"
        description="Six curated categories, each reviewed for quality before it goes live."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((category, i) => {
          const count = MOCK_PRODUCTS.filter((p) => p.category === category.id).length;
          return (
            <MotionSection
              key={category.id}
              as="div"
              delay={i * 0.05}
              y={12}
              className="h-full"
            >
              <Link
                href={`/explore?category=${category.id}`}
                className="group flex h-full flex-col gap-3 rounded-2xl border border-border/70 bg-card p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-card-hover"
              >
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <CategoryIcon name={category.icon} className="h-6 w-6" />
                </span>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-semibold">{category.name}</h3>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {category.description}
                </p>
                <span className="mt-auto pt-1 text-xs font-semibold uppercase tracking-wide text-primary">
                  {count} {count === 1 ? "product" : "products"}
                </span>
              </Link>
            </MotionSection>
          );
        })}
      </div>
    </MotionSection>
  );
}
