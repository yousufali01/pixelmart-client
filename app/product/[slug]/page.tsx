import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Eye, Share2 } from "lucide-react";

import { ProductCard, categoryName, findCreator } from "@/components/product/ProductCard";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductTabs } from "@/components/product/ProductTabs";
import { PurchaseCard } from "@/components/product/PurchaseCard";
import { ReviewSection } from "@/components/product/ReviewSection";
import { RatingStars } from "@/components/product/RatingStars";
import { Badge } from "@/components/ui/badge";
import { getAllProducts, getProduct } from "@/lib/api";
import { MOCK_PRODUCTS } from "@/lib/data";
import { formatCompact } from "@/lib/format";

// Static mode: unknown slugs get a true 404 before rendering (generateStaticParams below).
// NOTE for API mode (Phase 5): when NEXT_PUBLIC_API_URL serves products on demand,
// change this to `true` so new slugs render dynamically instead of 404ing.
export const dynamicParams = true;

export function generateStaticParams() {
  return MOCK_PRODUCTS.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Product not found" };

  return {
    title: product.title,
    description: product.subtitle,
    openGraph: { title: product.title, description: product.subtitle, images: ["/logo.png"] },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const creator = findCreator(product.creator);
  const related = (await getAllProducts()).filter(
    (p) => p.slug !== product.slug && p.category === product.category
  );

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/" className="transition-colors hover:text-primary">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        <Link href="/explore" className="transition-colors hover:text-primary">
          Explore
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        <Link
          href={`/explore?category=${product.category}`}
          className="transition-colors hover:text-primary"
        >
          {categoryName(product.category)}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        <span aria-current="page" className="text-foreground">
          {product.title}
        </span>
      </nav>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_360px]">
        {/* Main */}
        <div className="min-w-0">
          <ProductGallery category={product.category} title={product.title} />

          <div className="mt-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="violet">{categoryName(product.category)}</Badge>
              {product.trending && <Badge variant="mint">Trending</Badge>}
              <Badge variant="secondary">v{product.version}</Badge>
            </div>

            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-balance sm:text-4xl">
              {product.title}
            </h1>
            <p className="mt-2 text-base text-muted-foreground">{product.subtitle}</p>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <RatingStars rating={product.rating} size={15} />
                <span className="font-semibold text-foreground">{product.rating}</span>
                ({product.reviews})
              </span>
              <span className="flex items-center gap-1.5">
                <Eye className="h-4 w-4" aria-hidden />
                {formatCompact(product.sales)} sales
              </span>
              <span>
                Updated <time dateTime={product.updatedAt}>{product.updatedAt}</time>
              </span>
              <button
                type="button"
                className="flex items-center gap-1.5 font-medium transition-colors hover:text-primary"
              >
                <Share2 className="h-4 w-4" aria-hidden />
                Share
              </button>
            </div>

            <div className="mt-8">
              <ProductTabs product={product} />
            </div>

            <div className="mt-12">
              <ReviewSection
                productId={product.id || product.slug}
                slug={product.slug}
                rating={product.rating}
                reviewCount={product.reviews}
              />
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <aside>
          <PurchaseCard product={product} creator={creator} />
        </aside>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-border pt-12">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                Keep exploring
              </span>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Related products
              </h2>
            </div>
            <Link
              href={`/explore?category=${product.category}`}
              className="text-sm font-semibold text-primary hover:underline"
            >
              View all in {categoryName(product.category)}
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.slice(0, 3).map((item) => (
              <ProductCard key={item.slug} product={item} className="h-full" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
