import Link from "next/link";
import { ArrowRight, Layers, ShieldCheck, Sparkles } from "lucide-react";

import { LogoMark } from "@/components/brand/Logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const CHIPS = ["UI Kits & Figma", "Code Templates", "3D & Icons", "Design Systems"];

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: "Verified Quality",
    text: "Every product reviewed by admins before publishing.",
  },
  {
    icon: Layers,
    title: "Instant Downloads",
    text: "Short-lived signed links for verified buyers only.",
  },
  {
    icon: Sparkles,
    title: "90% Creator Revenue",
    text: "Creators keep 90% of every sale.",
  },
];

/**
 * Temporary on-brand landing shell (FRONTEND 01 — design system milestone).
 * Full homepage (hero, AI finder, featured/trending/creators/reviews) ships in Phase 1.
 */
export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 [background:radial-gradient(60%_50%_at_50%_0%,hsl(var(--primary)/0.14),transparent_70%)]"
        />

        <div className="mx-auto flex w-full max-w-7xl flex-col items-center px-4 pb-16 pt-16 text-center sm:px-6 md:pt-24">
          <Badge variant="violet" className="mb-6 px-3 py-1.5 text-sm">
            <LogoMark className="h-4 w-4" />
            Curated Digital Assets for Modern Builders
          </Badge>

          <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-balance sm:text-5xl md:text-6xl">
            Ship Faster with{" "}
            <span className="gradient-violet-navy-text">Premium Digital Products</span>
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Discover verified UI kits, Next.js templates, 3D assets, and design systems crafted by
            independent creators.
          </p>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/explore">
                Explore Products
                <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
              <Link href="/become-seller">Become a Seller</Link>
            </Button>
          </div>

          {/* Category chips */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
            {CHIPS.map((chip) => (
              <span
                key={chip}
                className="rounded-full border border-border bg-card px-4 py-1.5 text-sm font-medium text-muted-foreground shadow-sm"
              >
                {chip}
              </span>
            ))}
          </div>

          {/* Highlight cards */}
          <div className="mt-16 grid w-full max-w-5xl grid-cols-1 gap-4 sm:grid-cols-3">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="rounded-2xl border border-border/70 bg-card p-5 text-left shadow-card transition-all hover:-translate-y-1 hover:shadow-card-hover"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="mt-3 font-display text-base font-semibold">{title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>

          <p className="mt-12 text-xs font-medium uppercase tracking-widest text-muted-foreground/70">
            Homepage sections coming in Phase 1 — design system live
          </p>
        </div>
      </section>
    </>
  );
}
