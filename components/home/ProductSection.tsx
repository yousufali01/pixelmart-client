import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { ProductCard } from "@/components/product/ProductCard";
import { MotionSection } from "@/components/shared/MotionSection";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Button } from "@/components/ui/button";
import type { Product } from "@/lib/types";

export function ProductSection({
  eyebrow,
  title,
  description,
  products,
  viewAllHref = "/explore",
  viewAllLabel = "View all",
}: {
  eyebrow: string;
  title: string;
  description: string;
  products: Product[];
  viewAllHref?: string;
  viewAllLabel?: string;
}) {
  return (
    <MotionSection className="mx-auto w-full max-w-7xl px-4 sm:px-6">
      <SectionHeading
        eyebrow={eyebrow}
        title={title}
        description={description}
        action={
          <Button asChild variant="outline" size="sm">
            <Link href={viewAllHref}>
              {viewAllLabel}
              <ArrowRight />
            </Link>
          </Button>
        }
      />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product, i) => (
          <MotionSection key={product.slug} as="div" delay={i * 0.06} y={14} className="h-full">
            <ProductCard product={product} className="h-full" />
          </MotionSection>
        ))}
      </div>
    </MotionSection>
  );
}
