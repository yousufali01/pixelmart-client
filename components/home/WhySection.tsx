import { MotionSection } from "@/components/shared/MotionSection";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { CategoryIcon } from "@/components/product/CategoryIcon";
import { WHY_PIXELMART } from "@/lib/data";

export function WhySection() {
  return (
    <MotionSection className="mx-auto w-full max-w-7xl px-4 sm:px-6">
      <SectionHeading
        eyebrow="Why PixelMart"
        title="Built for trust, speed, and creators"
        description="Marketplace mechanics that protect buyers and reward the people who make great assets."
      />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {WHY_PIXELMART.map((item, i) => (
          <MotionSection key={item.title} as="div" delay={i * 0.08} y={14} className="h-full">
            <div className="group relative h-full overflow-hidden rounded-2xl border border-border/70 bg-card p-7 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover">
              <div
                aria-hidden
                className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-primary/5 transition-all group-hover:bg-primary/15"
              />
              <span className="relative inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-navy text-white shadow-lg shadow-primary/25">
                <CategoryIcon name={item.icon} className="h-6 w-6" />
              </span>
              <h3 className="relative mt-5 font-display text-lg font-semibold">{item.title}</h3>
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
