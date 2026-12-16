import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Coins,
  FileCheck2,
  Rocket,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";

import { ApplicationForm } from "@/components/seller/ApplicationForm";
import { MotionSection } from "@/components/shared/MotionSection";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Become a Seller",
  description:
    "Sell your UI kits, templates, and digital products on PixelMart — keep 90% of every sale with admin-verified quality.",
};

const BENEFITS = [
  {
    icon: Coins,
    title: "Keep 90% of every sale",
    text: "The highest consistent share in the market — transparent analytics, no hidden listing fees, payouts you can predict.",
  },
  {
    icon: ShieldCheck,
    title: "Verified means trusted",
    text: "The admin review badge turns browsers into buyers. Shoppers know your product passed a real quality check.",
  },
  {
    icon: BarChart3,
    title: "Real-time earnings",
    text: "Track sales, conversion, and downloads from a dashboard that shows exactly where your revenue comes from.",
  },
];

const STEPS = [
  {
    icon: FileCheck2,
    title: "Apply",
    text: "Tell us about your store and portfolio. A human reviews every application.",
  },
  {
    icon: UploadCloud,
    title: "Upload",
    text: "Add your product, files, and previews. Admins approve it within 24–48 hours.",
  },
  {
    icon: Rocket,
    title: "Earn",
    text: "Go live to thousands of builders and keep 90% of every verified sale.",
  },
];

export default function BecomeSellerPage() {
  const examplePrice = 49;
  const youKeep = (examplePrice * 0.9).toFixed(2);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Hero */}
      <header className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-semibold text-primary">
          <Coins className="h-3.5 w-3.5" />
          90% creator revenue
        </span>
        <h1 className="mt-5 font-display text-3xl font-bold leading-tight tracking-tight text-balance sm:text-5xl">
          Become a <span className="gradient-violet-navy-text">PixelMart Seller</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
          Turn your best templates, UI kits, and code into passive income. You create — we handle
          checkout, secure delivery, and buyer trust.
        </p>
        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg">
            <a href="#apply">
              Apply now
              <ArrowRight />
            </a>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/explore">See what&apos;s selling</Link>
          </Button>
        </div>
      </header>

      {/* Earnings example band */}
      <MotionSection className="mt-12">
        <div className="mx-auto grid max-w-3xl grid-cols-1 items-center gap-6 rounded-3xl bg-navy px-6 py-8 text-center text-white sm:grid-cols-3 sm:px-10">
          <div>
            <p className="text-xs uppercase tracking-wide text-white/50">Product sells for</p>
            <p className="font-display text-3xl font-bold">${examplePrice}</p>
          </div>
          <div className="hidden sm:block">
            <span className="font-display text-4xl font-bold text-mint">→</span>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-white/50">You keep 90%</p>
            <p className="font-display text-3xl font-bold text-mint">${youKeep}</p>
          </div>
        </div>
      </MotionSection>

      {/* Benefits */}
      <MotionSection className="mt-16">
        <SectionHeading
          eyebrow="Why creators choose us"
          title="Everything works in your favor"
          description="No listing fees, no algorithm roulette — just verified quality and a fair split."
        />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {BENEFITS.map(({ icon: Icon, title, text }, i) => (
            <MotionSection key={title} as="div" delay={i * 0.07} y={14} className="h-full">
              <div className="h-full rounded-2xl border border-border/70 bg-card p-7 shadow-card transition-all hover:-translate-y-1 hover:shadow-card-hover">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-navy text-white shadow-lg shadow-primary/25">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="mt-5 font-display text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </div>
            </MotionSection>
          ))}
        </div>
      </MotionSection>

      {/* Steps */}
      <MotionSection className="mt-16">
        <SectionHeading
          eyebrow="How it works"
          title="Live in three steps"
          description="From application to first sale — most creators are approved within two days."
        />
        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 sm:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="relative text-center">
              <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
                <Icon className="h-6 w-6" />
              </span>
              <p className="mt-3 text-xs font-bold uppercase tracking-widest text-primary">
                Step {i + 1}
              </p>
              <h3 className="mt-1 font-display text-lg font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </MotionSection>

      {/* Application */}
      <MotionSection id="apply" className="mt-16 scroll-mt-24">
        <div className="mx-auto max-w-3xl">
          <SectionHeading
            eyebrow="Ready?"
            title="Apply to sell"
            description="Fill in your store details — our team reviews every application personally."
          />
          <ApplicationForm />
        </div>
      </MotionSection>
    </div>
  );
}
