"use client";

import * as React from "react";
import Link from "next/link";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/lib/dashboard-api";
import { cn } from "@/lib/utils";

/*
 * Lightweight SVG charts for the dashboards (no chart dependency).
 * Palette (validated): series 1 = brand violet #7057FF; series 2 = mint,
 * #178264 on light surfaces and #18B88A on dark. Series 2 is also dashed /
 * spaced, so identity never rests on colour alone. One y-axis per chart.
 */
const SERIES_CLASS = ["text-[#7057FF]", "text-[#178264] dark:text-[#18B88A]"] as const;

/** Categorical slots for part-to-whole charts (validated all-pairs, light + dark). */
export const CATEGORY_CLASS = [
  "text-[#7057FF]",
  "text-[#178264] dark:text-[#18B88A]",
  "text-[#f47230] dark:text-[#e76624]",
] as const;

/** Reserved status colours — always shown with a text label. */
export const STATUS_CLASS = {
  good: "text-emerald-600 dark:text-emerald-400",
  warning: "text-amber-500 dark:text-amber-400",
  critical: "text-rose-600 dark:text-rose-400",
  neutral: "text-slate-400 dark:text-slate-500",
} as const;

export type ValueType = "currency" | "number";

/**
 * Change between the last two complete months, in percent (the current,
 * partial month is skipped). Null when there is no earlier month to compare.
 */
export function lastMonthTrend(values: number[]): number | null {
  if (values.length < 3) return null;
  const last = values[values.length - 2];
  const prev = values[values.length - 3];
  if (!prev) return null;
  return ((last - prev) / prev) * 100;
}

export function formatValue(value: number, type: ValueType): string {
  return type === "currency" ? formatMoney(value) : value.toLocaleString("en-US");
}

function formatAxis(value: number, type: ValueType): string {
  const compact =
    Math.abs(value) >= 1000
      ? `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`
      : String(Math.round(value * 100) / 100);
  return type === "currency" ? `$${compact}` : compact;
}

/** 0-based "nice" ticks so gridlines land on round numbers. */
function niceTicks(max: number, count = 4): number[] {
  if (max <= 0) return [0, 1];
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let v = 0; v <= max + step * 0.001; v += step) ticks.push(Math.round(v * 100) / 100);
  if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

/** "2026-03" → "Mar"; anything else is returned unchanged. */
export function monthLabel(key: string, withYear = false): string {
  const m = /^(\d{4})-(\d{2})$/.exec(key);
  if (!m) return key;
  const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 1));
  return date.toLocaleDateString("en-US", {
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
}

function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = React.useRef<T | null>(null);
  const [width, setWidth] = React.useState(0);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

export interface ChartSeries {
  key: string;
  label: string;
}

export interface ChartRow {
  label: string;
  /** Longer label for the tooltip (e.g. "March 2026"). */
  fullLabel?: string;
  [key: string]: number | string | undefined;
}

interface TrendChartProps {
  title: string;
  description?: string;
  data: ChartRow[];
  series: ChartSeries[];
  kind?: "area" | "bar";
  valueType?: ValueType;
  loading?: boolean;
  error?: string | null;
  emptyText?: string;
  height?: number;
  action?: React.ReactNode;
  className?: string;
}

const PAD = { top: 12, right: 12, bottom: 28, left: 52 };

export function TrendChart({
  title,
  description,
  data,
  series,
  kind = "area",
  valueType = "currency",
  loading = false,
  error = null,
  emptyText = "No activity in this period yet.",
  height = 240,
  action,
  className,
}: TrendChartProps) {
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = React.useState<number | null>(null);
  const gradientId = React.useId().replace(/:/g, "");

  const value = (row: ChartRow, key: string) => {
    const v = Number(row[key] ?? 0);
    return Number.isFinite(v) ? v : 0;
  };
  const hasData = data.some((row) => series.some((s) => value(row, s.key) !== 0));
  const max = Math.max(0, ...data.flatMap((row) => series.map((s) => value(row, s.key))));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1] || 1;

  const innerW = Math.max(0, width - PAD.left - PAD.right);
  const innerH = height - PAD.top - PAD.bottom;
  const n = data.length;
  const band = n > 0 ? innerW / n : 0;
  const xCenter = (i: number) =>
    kind === "bar" ? PAD.left + band * i + band / 2 : PAD.left + (n <= 1 ? innerW / 2 : (innerW * i) / (n - 1));
  const y = (v: number) => PAD.top + innerH - (v / top) * innerH;
  const labelEvery = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(innerW / 56))));

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const idx =
      kind === "bar"
        ? Math.floor(x / (band || 1))
        : Math.round((x / (innerW || 1)) * (n - 1));
    setHover(Math.min(n - 1, Math.max(0, idx)));
  };

  const hovered = hover !== null ? data[hover] : null;
  const tipLeft = hover !== null ? Math.min(Math.max(xCenter(hover), 90), Math.max(90, width - 90)) : 0;

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-2">
        <div className="space-y-1">
          <CardTitle className="text-base">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        <div className="flex items-center gap-4">
          {series.length > 1 && (
            <ul className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground" aria-label="Legend">
              {series.map((s, i) => (
                <li key={s.key} className="inline-flex items-center gap-1.5">
                  <svg width="18" height="8" aria-hidden className={SERIES_CLASS[i % 2]}>
                    <line
                      x1="1"
                      y1="4"
                      x2="17"
                      y2="4"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeDasharray={i === 1 && kind === "area" ? "4 3" : undefined}
                    />
                  </svg>
                  {s.label}
                </li>
              ))}
            </ul>
          )}
          {action}
        </div>
      </CardHeader>
      <CardContent>
        <div ref={wrapRef}>
        {loading ? (
          <Skeleton className="w-full rounded-xl" style={{ height }} />
        ) : error ? (
          <div
            className="flex items-center justify-center rounded-xl border border-dashed border-destructive/40 px-4 text-center text-sm text-destructive"
            style={{ height }}
          >
            {error}
          </div>
        ) : !hasData ? (
          <div
            className="flex items-center justify-center rounded-xl border border-dashed border-border px-4 text-center text-sm text-muted-foreground"
            style={{ height }}
          >
            {emptyText}
          </div>
        ) : (
          <div className="relative w-full" style={{ height }}>
            {width > 0 && (
              <svg width={width} height={height} role="img" aria-label={`${title} chart`} className="overflow-visible">
                <defs>
                  <linearGradient id={`g-${gradientId}`} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#7057FF" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#7057FF" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Grid + y-axis */}
                {ticks.map((t) => (
                  <g key={t}>
                    <line
                      x1={PAD.left}
                      x2={width - PAD.right}
                      y1={y(t)}
                      y2={y(t)}
                      className="stroke-border"
                      strokeDasharray={t === 0 ? undefined : "3 4"}
                    />
                    <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px]">
                      {formatAxis(t, valueType)}
                    </text>
                  </g>
                ))}

                {/* X labels */}
                {data.map((row, i) =>
                  i % labelEvery === 0 || i === n - 1 ? (
                    <text
                      key={`${row.label}-${i}`}
                      x={xCenter(i)}
                      y={height - 8}
                      textAnchor="middle"
                      className={cn("text-[11px]", hover === i ? "fill-foreground font-semibold" : "fill-muted-foreground")}
                    >
                      {row.label}
                    </text>
                  ) : null
                )}

                {kind === "bar"
                  ? (() => {
                      const groupW = Math.min(band * 0.7, 26 * series.length + 2 * (series.length - 1));
                      const barW = (groupW - 2 * (series.length - 1)) / series.length;
                      return data.map((row, i) => (
                        <g key={`${row.label}-${i}`}>
                          {hover === i && (
                            <rect
                              x={PAD.left + band * i + 2}
                              y={PAD.top}
                              width={Math.max(0, band - 4)}
                              height={innerH}
                              rx={8}
                              className="fill-muted/60"
                            />
                          )}
                          {series.map((s, si) => {
                            const v = value(row, s.key);
                            if (v <= 0) return null;
                            const h = Math.max(2, (v / top) * innerH);
                            const x = xCenter(i) - groupW / 2 + si * (barW + 2);
                            const r = Math.min(4, barW / 2);
                            const yTop = PAD.top + innerH - h;
                            return (
                              <path
                                key={s.key}
                                className={SERIES_CLASS[si % 2]}
                                fill="currentColor"
                                d={`M${x},${PAD.top + innerH} V${yTop + r} Q${x},${yTop} ${x + r},${yTop} H${x + barW - r} Q${x + barW},${yTop} ${x + barW},${yTop + r} V${PAD.top + innerH} Z`}
                              />
                            );
                          })}
                        </g>
                      ));
                    })()
                  : series.map((s, si) => {
                      const pts = data.map((row, i) => [xCenter(i), y(value(row, s.key))] as const);
                      const line = pts.map(([px, py], i) => `${i === 0 ? "M" : "L"}${px},${py}`).join(" ");
                      return (
                        <g key={s.key} className={SERIES_CLASS[si % 2]}>
                          {si === 0 && pts.length > 1 && (
                            <path
                              d={`${line} L${pts[pts.length - 1][0]},${PAD.top + innerH} L${pts[0][0]},${PAD.top + innerH} Z`}
                              fill={`url(#g-${gradientId})`}
                            />
                          )}
                          <path
                            d={line}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinejoin="round"
                            strokeLinecap="round"
                            strokeDasharray={si === 1 ? "5 4" : undefined}
                          />
                          {(pts.length === 1 || hover !== null) &&
                            pts.map(([px, py], i) =>
                              pts.length === 1 || hover === i ? (
                                <circle key={i} cx={px} cy={py} r={4.5} fill="currentColor" className="stroke-card" strokeWidth={2} />
                              ) : null
                            )}
                        </g>
                      );
                    })}

                {kind === "area" && hover !== null && (
                  <line
                    x1={xCenter(hover)}
                    x2={xCenter(hover)}
                    y1={PAD.top}
                    y2={PAD.top + innerH}
                    className="stroke-muted-foreground/40"
                    strokeDasharray="3 3"
                  />
                )}

                {/* Hit area */}
                <rect
                  x={PAD.left}
                  y={PAD.top}
                  width={innerW}
                  height={innerH}
                  fill="transparent"
                  onPointerMove={onMove}
                  onPointerLeave={() => setHover(null)}
                />
              </svg>
            )}

            {hovered && (
              <div
                className="pointer-events-none absolute top-0 z-10 min-w-[150px] -translate-x-1/2 rounded-xl border border-border/70 bg-popover/95 px-3 py-2 text-xs shadow-lg backdrop-blur"
                style={{ left: tipLeft }}
              >
                <p className="mb-1 font-semibold text-foreground">{hovered.fullLabel ?? hovered.label}</p>
                {series.map((s, si) => (
                  <p key={s.key} className="flex items-center justify-between gap-4 text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <span className={cn("h-2 w-2 rounded-full bg-current", SERIES_CLASS[si % 2])} aria-hidden />
                      {s.label}
                    </span>
                    <span className="font-semibold text-foreground">{formatValue(value(hovered, s.key), valueType)}</span>
                  </p>
                ))}
              </div>
            )}

            {/* Table view for screen readers */}
            <table className="sr-only">
              <caption>{title}</caption>
              <thead>
                <tr>
                  <th scope="col">Period</th>
                  {series.map((s) => (
                    <th key={s.key} scope="col">
                      {s.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((row, i) => (
                  <tr key={`${row.label}-${i}`}>
                    <th scope="row">{row.fullLabel ?? row.label}</th>
                    {series.map((s) => (
                      <td key={s.key}>{formatValue(value(row, s.key), valueType)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </CardContent>
    </Card>
  );
}

export interface BarListItem {
  key: string;
  label: string;
  value: number;
  /** Secondary text under the label. */
  meta?: string;
  href?: string;
  thumbnailUrl?: string;
}

/** Ranked horizontal bars with the value printed — for distributions and top lists. */
export function BarList({
  title,
  description,
  items,
  valueType = "number",
  loading = false,
  error = null,
  emptyText = "Nothing to show yet.",
  limit = 6,
  action,
  className,
}: {
  title: string;
  description?: string;
  items: BarListItem[];
  valueType?: ValueType;
  loading?: boolean;
  error?: string | null;
  emptyText?: string;
  limit?: number;
  action?: React.ReactNode;
  className?: string;
}) {
  const shown = items.slice(0, limit);
  const max = Math.max(1, ...shown.map((i) => i.value));

  return (
    <Card className={cn("h-full", className)}>
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
        <div className="space-y-1">
          <CardTitle className="text-base">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {action}
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full rounded-lg" />
            ))}
          </div>
        ) : error ? (
          <p className="rounded-xl border border-dashed border-destructive/40 p-6 text-center text-sm text-destructive">{error}</p>
        ) : shown.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{emptyText}</p>
        ) : (
          <ul className="space-y-3.5">
            {shown.map((item) => {
              const pct = item.value > 0 ? Math.max(3, (item.value / max) * 100) : 0;
              const labelNode = (
                <span className="truncate text-sm font-medium group-hover:text-primary">{item.label}</span>
              );
              return (
                <li key={item.key} className="group flex items-center gap-3">
                  {item.thumbnailUrl !== undefined &&
                    (item.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.thumbnailUrl} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-lg border border-border/70 object-cover" />
                    ) : (
                      <span className="h-10 w-10 shrink-0 rounded-lg bg-muted" aria-hidden />
                    ))}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      {item.href ? (
                        <Link href={item.href} className="min-w-0 truncate">
                          {labelNode}
                        </Link>
                      ) : (
                        labelNode
                      )}
                      <span className="shrink-0 text-sm font-semibold tabular-nums">{formatValue(item.value, valueType)}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-[#7057FF] transition-[width] duration-500" style={{ width: `${pct}%` }} />
                    </div>
                    {item.meta && <p className="mt-1 truncate text-[11px] text-muted-foreground">{item.meta}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}


export interface DonutItem {
  key: string;
  label: string;
  value: number;
  /** Text-colour class for the segment (CATEGORY_CLASS / STATUS_CLASS). */
  colorClass: string;
  href?: string;
}

/** Part-to-whole ring with a labelled legend (value + share always printed). */
export function DonutChart({
  title,
  description,
  items,
  totalLabel = "Total",
  loading = false,
  error = null,
  emptyText = "Nothing to show yet.",
  className,
}: {
  title: string;
  description?: string;
  items: DonutItem[];
  totalLabel?: string;
  loading?: boolean;
  error?: string | null;
  emptyText?: string;
  className?: string;
}) {
  const [active, setActive] = React.useState<string | null>(null);
  const total = items.reduce((sum, i) => sum + Math.max(0, i.value), 0);
  const size = 168;
  const stroke = 22;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const gap = items.filter((i) => i.value > 0).length > 1 ? 3 : 0;
  let offset = 0;
  const focused = items.find((i) => i.key === active);

  return (
    <Card className={cn("h-full min-w-0 overflow-hidden", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center gap-6">
            <Skeleton className="h-40 w-40 shrink-0 rounded-full" />
            <div className="w-full space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-5 w-full" />
              ))}
            </div>
          </div>
        ) : error ? (
          <p className="rounded-xl border border-dashed border-destructive/40 p-6 text-center text-sm text-destructive">{error}</p>
        ) : total === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{emptyText}</p>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-6">
            <div className="relative shrink-0" style={{ width: size, height: size }}>
              <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" role="img" aria-label={`${title} chart`}>
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-muted" />
                {items.map((item) => {
                  if (item.value <= 0) return null;
                  const len = (item.value / total) * c;
                  const seg = (
                    <circle
                      key={item.key}
                      cx={size / 2}
                      cy={size / 2}
                      r={r}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={active === item.key ? stroke + 4 : stroke}
                      strokeDasharray={`${Math.max(0, len - gap)} ${c}`}
                      strokeDashoffset={-offset}
                      className={cn(item.colorClass, "cursor-pointer transition-[stroke-width,opacity] duration-200", active && active !== item.key && "opacity-40")}
                      onPointerEnter={() => setActive(item.key)}
                      onPointerLeave={() => setActive(null)}
                    />
                  );
                  offset += len;
                  return seg;
                })}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-display text-2xl font-bold tabular-nums">
                  {(focused ? focused.value : total).toLocaleString("en-US")}
                </span>
                <span className="max-w-[96px] truncate text-[11px] text-muted-foreground">{focused ? focused.label : totalLabel}</span>
              </div>
            </div>
            <ul className="min-w-0 flex-1 basis-[200px] space-y-2.5">
              {items.map((item) => {
                const pct = total ? Math.round((item.value / total) * 100) : 0;
                const row = (
                  <>
                    <span className="flex min-w-0 items-center gap-2">
                      <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full bg-current", item.colorClass)} aria-hidden />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="shrink-0 tabular-nums">
                      <span className="font-semibold">{item.value.toLocaleString("en-US")}</span>
                      <span className="ml-1.5 text-xs text-muted-foreground">{pct}%</span>
                    </span>
                  </>
                );
                const cls = cn(
                  "flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors",
                  active === item.key ? "bg-muted" : "hover:bg-muted/60"
                );
                return (
                  <li key={item.key} onPointerEnter={() => setActive(item.key)} onPointerLeave={() => setActive(null)}>
                    {item.href ? (
                      <Link href={item.href} className={cls}>
                        {row}
                      </Link>
                    ) : (
                      <div className={cls}>{row}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
