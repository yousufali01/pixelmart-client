import { AIAssetFinder } from "@/components/home/AIAssetFinder";
import { CategoryGrid } from "@/components/home/CategoryGrid";
import { CreatorsSection } from "@/components/home/CreatorsSection";
import { Hero } from "@/components/home/Hero";
import { ProductSection } from "@/components/home/ProductSection";
import { SellerCTA } from "@/components/home/SellerCTA";
import { Testimonials } from "@/components/home/Testimonials";
import { TrendingSection } from "@/components/home/TrendingSection";
import { WhySection } from "@/components/home/WhySection";
import { getAllProducts, getCreators, getFeatured, getTrending } from "@/lib/api";

export default async function HomePage() {
  const [featured, trending, creators, allProducts] = await Promise.all([
    getFeatured(4),
    getTrending(6),
    getCreators(6),
    getAllProducts(),
  ]);

  return (
    <>
      <Hero spotlight={featured[0] ?? allProducts[0]} />

      <div className="flex flex-col gap-16 py-12 sm:gap-20 sm:py-16">
        <CategoryGrid />

        <section className="mx-auto w-full max-w-7xl px-4 sm:px-6">
          <AIAssetFinder products={allProducts} />
        </section>

        <ProductSection
          eyebrow="Featured products"
          title="Hand-picked, ready to download"
          description="Admin-approved assets ready for instant download."
          products={featured}
        />

        <TrendingSection products={trending} />

        <CreatorsSection creators={creators} />

        <WhySection />

        <Testimonials />

        <SellerCTA />
      </div>
    </>
  );
}
