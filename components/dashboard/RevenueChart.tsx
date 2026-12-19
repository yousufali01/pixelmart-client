"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/lib/dashboard-api";

export interface ChartPoint {
  label: string;
  value: number;
}

interface RevenueChartProps {
  title: string;
  description?: string;
  data: ChartPoint[];
  loading?: boolean;
  valueType?: "currency" | "number";
}

export function RevenueChart({
  title,
  description,
  data,
  loading = false,
  valueType = "currency",
}: RevenueChartProps) {
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-48 w-full rounded-xl" />
        ) : data.length === 0 ? (
          <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
            No chart activity yet.
          </div>
        ) : (
          <div className={`flex h-52 items-end pt-6 ${data.length > 8 ? "gap-1 sm:gap-1.5" : "gap-2 sm:gap-3"}`}>
            {data.map((point) => {
              // A month with no sales draws no bar, so it never looks like revenue.
              const pct = point.value > 0 ? Math.max(6, Math.round((point.value / max) * 100)) : 0;
              const formatted =
                valueType === "currency" ? formatMoney(point.value) : String(point.value);
              return (
                <div
                  key={point.label}
                  className="group flex min-w-0 flex-1 flex-col items-center gap-2"
                >
                  <div className="relative flex h-40 w-full items-end justify-center rounded-lg bg-muted/40 p-1">
                    <div
                      style={{ height: `${pct}%` }}
                      className="w-full max-w-[36px] rounded-md bg-gradient-to-t from-primary to-mint transition-all duration-300 group-hover:opacity-90"
                    />
                    <span className="pointer-events-none absolute -top-6 hidden rounded bg-navy px-1.5 py-0.5 text-[10px] font-medium text-white shadow group-hover:block dark:bg-card dark:text-foreground">
                      {formatted}
                    </span>
                  </div>
                  <span className="max-w-full truncate text-[11px] font-medium text-muted-foreground">
                    {point.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
