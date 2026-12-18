import Link from "next/link";
import { ArrowRight, BarChart3, ShieldCheck, Sparkles, Wallet } from "lucide-react";

import { MotionSection } from "@/components/shared/MotionSection";
import { Button } from "@/components/ui/button";

const PERKS = [
  {
    icon: Wallet,
    title: "90% revenue share",
    text: "Keep 90% of every sale you make.",
  },
  {
    icon: ShieldCheck,
    title: "Admin-verified marketplace",
    text: "Reviewed listings buyers can trust.",
  },
  {
    icon: BarChart3,
    title: "Seller dashboard",
    text: "Track products, orders, and earnings.",
  },
] as const;

export function SellerCTA() {
  return (
    <MotionSection className="mx-auto w-full max-w-7xl px-4 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl gradient-violet-navy px-6 py-12 text-white sm:px-10 sm:py-14 lg:px-14 lg:py-16">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-mint/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgba(255,255,255,0.4)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.4)_1px,transparent_1px)] [background-size:36px_36px] [mask-image:radial-gradient(70%_70%_at_30%_30%,black,transparent)]"
        />

        <div className="relative grid items-center gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
          <div className="text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-mint" />
              Become a Seller
            </span>
            <h2 className="mt-5 font-display text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-[2.6rem] lg:leading-[1.1]">
              Ready to sell your digital creations?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base lg:mx-0">
              Join PixelMart as a creator, upload your templates, UI kits, or code assets, and earn
              90% on every sale — backed by admin verification that helps buyers trust your work.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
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

          <ul className="grid gap-3">
            {PERKS.map((perk) => (
              <li
                key={perk.title}
                className="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 px-4 py-4 backdrop-blur-sm transition-colors duration-300 hover:bg-white/15 sm:px-5"
              >
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-mint">
                  <perk.icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-sm font-semibold sm:text-base">
                    {perk.title}
                  </span>
                  <span className="block text-xs text-white/70 sm:text-sm">{perk.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </MotionSection>
  );
}
