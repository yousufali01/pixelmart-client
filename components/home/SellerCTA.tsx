import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

import { MotionSection } from "@/components/shared/MotionSection";
import { Button } from "@/components/ui/button";

export function SellerCTA() {
  return (
    <MotionSection className="mx-auto w-full max-w-7xl px-4 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl gradient-violet-navy px-6 py-14 text-center text-white sm:px-12 sm:py-16">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-mint/25 blur-3xl"
        />

        <div className="relative mx-auto max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5 text-mint" />
            Join 3,200+ creators
          </span>
          <h2 className="mt-5 font-display text-3xl font-bold tracking-tight text-balance sm:text-4xl">
            Ready to sell your digital creations?
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/75 sm:text-base">
            Join PixelMart as a creator, upload your templates or UI kits, and earn 90% on every
            sale — with admin verification that makes buyers trust your work.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" variant="mint" className="w-full sm:w-auto">
              <Link href="/become-seller">
                Become a Seller
                <ArrowRight />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="w-full border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white sm:w-auto"
            >
              <Link href="/explore">Explore Products</Link>
            </Button>
          </div>
        </div>
      </div>
    </MotionSection>
  );
}
