import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Globe, HeartHandshake, Lightbulb, Users } from "lucide-react";

import { MotionSection } from "@/components/shared/MotionSection";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Button } from "@/components/ui/button";
import { getMarketplaceStats } from "@/lib/api";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "PixelMart is a curated multi-vendor marketplace where independent creators sell verified digital products to builders worldwide.",
};


const VALUES = [
  {
    icon: BadgeCheck,
    title: "Quality over quantity",
    text: "Every listing is reviewed by a human admin before it goes live. If it isn't genuinely useful, it doesn't ship.",
  },
  {
    icon: HeartHandshake,
    title: "Creators first",
    text: "Creators keep 90% of every sale, with transparent analytics and payouts they can actually predict.",
  },
  {
    icon: Globe,
    title: "Built for the web",
    text: "From Figma kits to full-stack starters, everything on PixelMart is made by people who ship real products.",
  },
  {
    icon: Lightbulb,
    title: "Always improving",
    text: "AI-assisted discovery, instant signed downloads, and a marketplace experience that gets smarter every week.",
  },
];

export const revalidate = 60;

export default async function AboutPage() {
  // Live totals from the database; "—" when a count can't be loaded. The 90% share is
  // the platform's fixed commission policy (10% platform fee), not a statistic.
  const live = await getMarketplaceStats();
  const show = (n: number | null) => (n == null ? "—" : n.toLocaleString("en-US"));
  const STATS = [
    { value: show(live.products), label: "Approved products" },
    { value: show(live.sellers), label: "Active creators" },
    { value: show(live.categories), label: "Product categories" },
    { value: "90%", label: "Creator revenue share" },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Hero */}
      <header className="max-w-3xl">
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          About PixelMart
        </span>
        <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-balance sm:text-5xl">
          A marketplace where great digital products{" "}
          <span className="gradient-violet-navy-text">earn what they deserve</span>
        </h1>
        <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
          PixelMart connects independent creators with builders who need shortcuts — verified UI
          kits, production-ready templates, 3D assets, and design systems, all reviewed by real
          people before they reach your download folder.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/explore">
              Explore Products
              <ArrowRight />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/become-seller">Become a Seller</Link>
          </Button>
        </div>
      </header>

      {/* Stats */}
      <MotionSection className="mt-14">
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {STATS.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-border/70 bg-card p-6 text-center shadow-card"
            >
              <dd className="font-display text-3xl font-bold tracking-tight text-primary sm:text-4xl">
                {stat.value}
              </dd>
              <dt className="mt-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {stat.label}
              </dt>
            </div>
          ))}
        </dl>
      </MotionSection>

      {/* Story */}
      <MotionSection className="mt-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <SectionHeading
              eyebrow="Our story"
              title="Built by builders, for builders"
              align="left"
              className="mb-6"
            />
            <div className="space-y-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
              <p>
                PixelMart started in Dhaka in 2023 with a simple frustration: finding genuinely
                good digital assets meant digging through marketplaces full of abandoned files,
                broken layers, and zero accountability.
              </p>
              <p>
                So we built the opposite — a curated, multi-vendor marketplace where every product
                passes a human review, downloads are protected with signed links, and creators keep
                the overwhelming majority of what they earn.
              </p>
              <p>
                Today, designers, founders, and frontend engineers use PixelMart to
                ship interfaces faster, while independent studios build sustainable businesses
                selling their best work.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {VALUES.map(({ icon: Icon, title, text }, i) => (
              <div
                key={title}
                className="flex gap-4 rounded-2xl border border-border/70 bg-card p-5 shadow-card"
              >
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-base font-semibold">
                    <span className="mr-2 text-xs font-bold text-muted-foreground">
                      0{i + 1}
                    </span>
                    {title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </MotionSection>

      {/* Team / promise band */}
      <MotionSection className="mt-16">
        <div className="relative overflow-hidden rounded-3xl gradient-violet-navy px-6 py-14 text-center text-white sm:px-12">
          <Users className="mx-auto h-10 w-10 text-mint" aria-hidden />
          <h2 className="mt-4 font-display text-2xl font-bold tracking-tight sm:text-3xl">
            The PixelMart promise
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
            Verified quality, protected downloads, and 90% creator revenue — or we&apos;ll make it
            right within 14 days of your purchase.
          </p>
          <Button asChild size="lg" variant="mint" className="mt-7">
            <Link href="/explore">Start exploring</Link>
          </Button>
        </div>
      </MotionSection>
    </div>
  );
}
