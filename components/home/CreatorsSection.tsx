"use client";

import * as React from "react";
import Link from "next/link";
import { BadgeCheck, Package } from "lucide-react";

import { MotionSection } from "@/components/shared/MotionSection";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { EmptyState, ErrorState } from "@/components/shared/States";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/dashboard-api";
import type { FeaturedCreator } from "@/lib/types";

const LIMIT = 6;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function CreatorsSection() {
  const [creators, setCreators] = React.useState<FeaturedCreator[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  // creator id → thumbnail of one of their products, used when they have no logo
  const [covers, setCovers] = React.useState<Record<string, string>>({});
  const [reloadKey, setReloadKey] = React.useState(0);

  React.useEffect(() => {
    let active = true;

    async function load() {
      setCreators(null);
      setError(null);
      try {
        const res = await apiRequest<FeaturedCreator[]>(`/creators?limit=${LIMIT}`);
        const list = Array.isArray(res.data) ? res.data : [];
        if (active) setCreators(list);
        const found = await Promise.all(
          list
            .filter((c) => !c.logoUrl && c.productCount > 0)
            .map(async (c) => {
              try {
                const r = await apiRequest<{ thumbnailUrl?: string }[]>(
                  `/products?seller=${encodeURIComponent(c.id)}&sort=best-selling&limit=4`
                );
                return [c.id, r.data?.find((p) => p.thumbnailUrl)?.thumbnailUrl ?? ""] as const;
              } catch {
                return [c.id, ""] as const; // the initials stay
              }
            })
        );
        if (active) setCovers(Object.fromEntries(found));
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load creators");
        }
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const loading = creators === null && error === null;

  return (
    <MotionSection className="mx-auto w-full max-w-7xl px-4 sm:px-6">
      <SectionHeading
        eyebrow="Featured creators"
        title="Top studios & independent designers"
        description="The people behind PixelMart's most loved products."
      />

      {loading && (
        <div
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          aria-label="Loading creators"
          aria-busy="true"
        >
          {Array.from({ length: LIMIT }).map((_, i) => (
            <div
              key={i}
              className="flex h-full flex-col rounded-2xl border border-border/70 bg-card p-6 shadow-card"
            >
              <div className="flex items-start gap-4">
                <Skeleton className="h-14 w-14 rounded-2xl" />
                <div className="flex-1 space-y-2 pt-1">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
              <div className="mt-5 space-y-2">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
              </div>
              <div className="mt-6 border-t border-border/70 pt-4">
                <Skeleton className="h-5 w-24" />
              </div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <ErrorState
          title="Couldn't load featured creators"
          description={error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      )}

      {!loading && !error && creators && creators.length === 0 && (
        <EmptyState
          title="No featured creators yet"
          description="Approved sellers will appear here as they publish products."
        />
      )}

      {!loading && !error && creators && creators.length > 0 && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {creators.map((creator, i) => {
            const shopName = creator.shopName || "PixelMart Creator";
            const image = creator.logoUrl || covers[creator.id];
            return (
              <MotionSection key={creator.id} as="div" delay={i * 0.05} y={14} className="h-full">
                <Link
                  href={`/sellers/${creator.id}`}
                  className="group flex h-full flex-col rounded-2xl border border-border/70 bg-card p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex items-start gap-4">
                    {image ? (
                      <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-border/70 bg-secondary">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={image}
                          alt={creator.logoUrl ? `${shopName} logo` : `Product by ${shopName}`}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </span>
                    ) : (
                      <span
                        aria-hidden
                        className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 font-display text-base font-bold text-primary"
                      >
                        {initials(shopName)}
                      </span>
                    )}

                    <div className="min-w-0">
                      <h3 className="flex items-center gap-1.5 font-display text-base font-semibold">
                        <span className="truncate transition-colors group-hover:text-primary">
                          {shopName}
                        </span>
                        <BadgeCheck
                          className="h-4 w-4 shrink-0 text-primary"
                          aria-label="Verified seller"
                        />
                      </h3>
                      {creator.shopSlug && (
                        <p className="truncate text-sm text-muted-foreground">
                          @{creator.shopSlug}
                        </p>
                      )}
                    </div>
                  </div>

                  <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                    {creator.bio || "Independent creator on PixelMart."}
                  </p>

                  <div className="mt-auto flex items-center justify-between border-t border-border/70 pt-4">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                      <Package className="h-4 w-4 text-primary" aria-hidden />
                      {creator.productCount}{" "}
                      <span className="font-normal text-muted-foreground">
                        {creator.productCount === 1 ? "product" : "products"}
                      </span>
                    </span>
                    <span className="text-xs font-semibold text-primary">View shop</span>
                  </div>
                </Link>
              </MotionSection>
            );
          })}
        </div>
      )}
    </MotionSection>
  );
}
