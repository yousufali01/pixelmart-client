import { MotionSection } from "@/components/shared/MotionSection";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { CategoryIcon } from "@/components/product/CategoryIcon";
import { cn } from "@/lib/utils";

const REASONS = [
  {
    icon: "shield",
    title: "Secure purchases",
    text: "Checkout is handled by Stripe, and every product is reviewed by admins before it goes live.",
    accent: "from-primary to-navy shadow-primary/25",
  },
  {
    icon: "download",
    title: "Protected instant downloads",
    text: "Short-lived signed download links deliver your files immediately — only verified buyers can access them.",
    accent: "from-mint to-[hsl(var(--mint-strong))] shadow-mint/25",
  },
  {
    icon: "coins",
    title: "Creator-friendly selling tools",
    text: "Creators keep 90% of every sale and track earnings, orders, and products from a dedicated seller dashboard.",
    accent: "from-navy to-[#4C3BA8] shadow-navy/25 dark:from-primary dark:to-[#4C3BA8]",
  },
  {
    icon: "sparkles",
    title: "Transparent product details",
    text: "Every listing surfaces version, formats, file size, changelog, and verified buyer ratings up front.",
    accent: "from-[#4C3BA8] to-primary shadow-primary/25",
  },
] as const;

export function WhySection() {
  return (
    <MotionSection className="mx-auto w-full max-w-7xl px-4 sm:px-6">
      <SectionHeading
        eyebrow="Why PixelMart"
        title="Built for trust, speed, and creators"
        description="Marketplace mechanics that protect buyers and reward the people who make great assets."
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {REASONS.map((item, i) => (
          <MotionSection key={item.title} as="div" delay={i * 0.07} y={14} className="h-full">
            <div className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-card-hover sm:p-7">
              <div
                aria-hidden
                className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-primary/5 blur-xl transition-all duration-500 group-hover:bg-primary/15"
              />
              <span
                aria-hidden
                className="pointer-events-none absolute right-5 top-5 font-display text-xs font-semibold tabular-nums text-muted-foreground/40"
              >
                {String(i + 1).padStart(2, "0")}
              </span>

              <span
                className={cn(
                  "relative inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg transition-transform duration-300 group-hover:scale-105",
                  item.accent
                )}
              >
                <CategoryIcon name={item.icon} className="h-6 w-6" />
              </span>

              <h3 className="relative mt-5 font-display text-lg font-semibold tracking-tight">
                {item.title}
              </h3>
              <p className="relative mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.text}
              </p>
            </div>
          </MotionSection>
        ))}
      </div>
    </MotionSection>
  );
}
