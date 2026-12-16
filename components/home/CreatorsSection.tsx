import Link from "next/link";
import { BadgeCheck, MapPin, Star } from "lucide-react";

import { Avatar } from "@/components/product/Avatar";
import { MotionSection } from "@/components/shared/MotionSection";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { formatCompact } from "@/lib/format";
import type { Creator } from "@/lib/types";

export function CreatorsSection({ creators }: { creators: Creator[] }) {
  return (
    <MotionSection className="mx-auto w-full max-w-7xl px-4 sm:px-6">
      <SectionHeading
        eyebrow="Featured creators"
        title="Top studios & independent designers"
        description="The people behind PixelMart's most loved products."
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {creators.map((creator, i) => (
          <MotionSection key={creator.username} as="div" delay={i * 0.05} y={14} className="h-full">
            <Link
              href={`/explore?q=${encodeURIComponent(creator.name)}`}
              className="group flex h-full flex-col rounded-2xl border border-border/70 bg-card p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-card-hover"
            >
              <div className="flex items-start gap-4">
                <Avatar
                  initials={creator.initials}
                  tone={creator.tone}
                  className="h-14 w-14 text-base"
                />
                <div className="min-w-0">
                  <h3 className="flex items-center gap-1.5 font-display text-base font-semibold">
                    <span className="truncate">{creator.name}</span>
                    {creator.verified && (
                      <BadgeCheck className="h-4 w-4 shrink-0 text-primary" aria-label="Verified" />
                    )}
                  </h3>
                  <p className="truncate text-sm text-muted-foreground">@{creator.username}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" />
                    {creator.location}
                  </p>
                </div>
              </div>

              <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                {creator.tagline}
              </p>

              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-border/70 pt-4 text-center">
                <div>
                  <p className="font-display text-sm font-bold">{creator.products}</p>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    Products
                  </p>
                </div>
                <div>
                  <p className="font-display text-sm font-bold">{formatCompact(creator.sales)}</p>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Sales</p>
                </div>
                <div>
                  <p className="flex items-center justify-center gap-1 font-display text-sm font-bold">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {creator.rating}
                  </p>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Rating</p>
                </div>
              </div>
            </Link>
          </MotionSection>
        ))}
      </div>
    </MotionSection>
  );
}
