"use client";

import { TrendChart } from "@/components/dashboard/Charts";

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

/** Single-series bar chart (kept for existing callers; renders TrendChart). */
export function RevenueChart({
  title,
  description,
  data,
  loading = false,
  valueType = "currency",
}: RevenueChartProps) {
  return (
    <TrendChart
      title={title}
      description={description}
      data={data.map((d) => ({ label: d.label, value: d.value }))}
      series={[{ key: "value", label: title }]}
      kind="bar"
      valueType={valueType}
      loading={loading}
      emptyText="No chart activity yet."
    />
  );
}
