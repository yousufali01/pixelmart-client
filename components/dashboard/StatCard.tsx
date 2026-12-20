import { TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type StatTone = "violet" | "mint" | "navy" | "amber" | "rose" | "sky";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: StatTone;
  loading?: boolean;
  className?: string;
  /** Month-over-month change in percent; omit when there is no history. */
  trend?: number | null;
  trendLabel?: string;
}

const TONES: Record<StatTone, string> = {
  violet: "bg-primary/10 text-primary ring-primary/15",
  mint: "bg-mint/15 text-[hsl(var(--mint-strong))] ring-mint/20",
  navy: "bg-navy/10 text-navy ring-navy/10 dark:bg-white/10 dark:text-white dark:ring-white/10",
  amber: "bg-amber-500/10 text-amber-600 ring-amber-500/20 dark:text-amber-400",
  rose: "bg-rose-500/10 text-rose-600 ring-rose-500/20 dark:text-rose-400",
  sky: "bg-sky-500/10 text-sky-600 ring-sky-500/20 dark:text-sky-400",
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = "violet",
  loading = false,
  className,
  trend = null,
  trendLabel = "vs last month",
}: StatCardProps) {
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-5 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-card-hover",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-muted-foreground">{title}</p>
        <span
          className={cn(
            "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform duration-300 group-hover:scale-105",
            TONES[tone]
          )}
        >
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      {loading ? (
        <Skeleton className="mt-2 h-8 w-28" />
      ) : (
        <p className="mt-1 truncate font-display text-2xl font-bold tracking-tight tabular-nums sm:text-[28px]">
          {value}
        </p>
      )}
      {subtitle &&
        (loading ? (
          <Skeleton className="mt-2 h-3 w-36" />
        ) : (
          <p className="mt-1.5 truncate text-xs text-muted-foreground">{subtitle}</p>
        ))}
      {!loading && trend !== null && Number.isFinite(trend) && (
        <p className="mt-2 flex items-center gap-1.5 text-xs">
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold",
              Math.abs(trend) < 0.05
                ? "bg-muted text-muted-foreground"
                : trend > 0
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "bg-rose-500/10 text-rose-700 dark:text-rose-400"
            )}
          >
            {Math.abs(trend) < 0.05 ? null : trend > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {Math.abs(trend) < 0.05 ? "0%" : `${trend > 0 ? "+" : ""}${trend.toFixed(Math.abs(trend) < 10 ? 1 : 0)}%`}
          </span>
          <span className="text-muted-foreground">{trendLabel}</span>
        </p>
      )}
    </div>
  );
}
