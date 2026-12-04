"use client";

import { useEffect, useId, useState } from "react";
import { useTheme } from "next-themes";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps,
} from "recharts";
import { Table2 } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Recharts writes colours as SVG attributes, where CSS var() doesn't resolve,
 * so read the computed tokens and refresh them when the theme changes.
 */
function useChartTheme() {
  const { resolvedTheme } = useTheme();
  const [t, setT] = useState({ c1: "#7C3AED", c2: "#0891B2", grid: "#E9E5F6", muted: "#686380", surface: "#FFFFFF" });
  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    const rgb = (name: string) => `rgb(${css.getPropertyValue(name).trim().split(/\s+/).join(",")})`;
    setT({ c1: rgb("--chart-1"), c2: rgb("--chart-2"), grid: rgb("--border"), muted: rgb("--muted"), surface: rgb("--surface") });
  }, [resolvedTheme]);
  return t;
}

export type Datum = { label: string; value: number | null; hint?: string };

type CardProps = {
  title: string;
  description?: string;
  data: Datum[];
  /** Formats values for axis, tooltip and table. */
  format?: (v: number) => string;
  valueLabel: string;
  className?: string;
  children: React.ReactNode;
  empty?: string;
};

/** Chart frame with a title and an accessible "view as table" toggle. */
export function ChartCard({ title, description, data, format = String, valueLabel, className, children, empty }: CardProps) {
  const [table, setTable] = useState(false);
  const hasData = data.some((d) => d.value != null && d.value !== 0);
  return (
    <section className={cn("rounded-3xl border border-border bg-surface p-5 shadow-card", className)} aria-label={title}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-sans text-base font-medium">{title}</h3>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
        {hasData && (
          <button
            type="button"
            onClick={() => setTable((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs text-muted hover:text-text"
            aria-pressed={table}
          >
            <Table2 className="size-3.5" aria-hidden /> {table ? "Chart" : "Table"}
          </button>
        )}
      </div>
      {!hasData ? (
        <p className="flex h-48 items-center justify-center rounded-xl bg-surface-2/60 text-sm text-muted">{empty ?? "No data yet"}</p>
      ) : table ? (
        <div className="max-h-64 overflow-y-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-muted">
                <th className="pb-2 font-medium">Label</th>
                <th className="pb-2 text-right font-medium">{valueLabel}</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.label} className="border-t border-border/70">
                  <td className="py-2">{d.label}</td>
                  <td className="py-2 text-right tabular-nums">{d.value == null ? "—" : format(d.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </section>
  );
}

function ChartTooltip({ active, payload, label, format, valueLabel }: TooltipProps<number, string> & { format: (v: number) => string; valueLabel: string }) {
  if (!active || !payload?.length) return null;
  const v = payload[0]!.value;
  const hint = (payload[0]!.payload as Datum).hint;
  return (
    <div className="rounded-xl border border-border bg-surface px-3 py-2 text-xs shadow-lift">
      <p className="font-medium text-text">{label}</p>
      <p className="mt-0.5 text-muted">
        {valueLabel}: <span className="font-medium tabular-nums text-text">{v == null ? "—" : format(Number(v))}</span>
      </p>
      {hint && <p className="mt-0.5 text-muted">{hint}</p>}
    </div>
  );
}

type SeriesProps = {
  data: Datum[];
  format?: (v: number) => string;
  valueLabel: string;
  series?: 1 | 2;
  height?: number;
  domain?: [number, number];
  reference?: { value: number; label: string };
};

/** Single-series trend over time with a crosshair tooltip. */
export function TrendArea({ data, format = String, valueLabel, series = 1, height = 220, domain }: SeriesProps) {
  const t = useChartTheme();
  const id = useId().replace(/:/g, "");
  const color = series === 1 ? t.c1 : t.c2;
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id={`fill-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.22} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={t.grid} strokeDasharray="3 3" />
          <XAxis dataKey="label" tick={{ fill: t.muted, fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={16} />
          <YAxis tick={{ fill: t.muted, fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => format(Number(v))} width={56} domain={domain} allowDecimals={false} />
          <Tooltip cursor={{ stroke: t.muted, strokeDasharray: "3 3" }} content={<ChartTooltip format={format} valueLabel={valueLabel} />} />
          <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2} fill={`url(#fill-${id})`} connectNulls dot={false} activeDot={{ r: 5, stroke: t.surface, strokeWidth: 2 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Single-series bars (vertical or horizontal) with rounded data-ends and an optional reference line. */
export function SimpleBars({
  data,
  format = String,
  valueLabel,
  series = 1,
  height = 240,
  domain,
  reference,
  horizontal,
}: SeriesProps & { horizontal?: boolean }) {
  const t = useChartTheme();
  const color = series === 1 ? t.c1 : t.c2;
  const h = horizontal ? Math.max(height, data.length * 34 + 30) : height;
  return (
    <div style={{ height: h }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 8, right: 12, left: horizontal ? 8 : -12, bottom: 0 }} barCategoryGap={horizontal ? 8 : "24%"}>
          <CartesianGrid horizontal={!horizontal} vertical={!!horizontal} stroke={t.grid} strokeDasharray="3 3" />
          {horizontal ? (
            <>
              <XAxis type="number" tick={{ fill: t.muted, fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => format(Number(v))} domain={domain} />
              <YAxis type="category" dataKey="label" tick={{ fill: t.muted, fontSize: 11 }} tickLine={false} axisLine={false} width={110} />
            </>
          ) : (
            <>
              <XAxis dataKey="label" tick={{ fill: t.muted, fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={8} />
              <YAxis tick={{ fill: t.muted, fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => format(Number(v))} width={56} domain={domain} allowDecimals={false} />
            </>
          )}
          <Tooltip cursor={{ fill: t.grid, opacity: 0.4 }} content={<ChartTooltip format={format} valueLabel={valueLabel} />} />
          {reference && (
            <ReferenceLine
              {...(horizontal ? { x: reference.value } : { y: reference.value })}
              stroke={t.muted}
              strokeDasharray="4 4"
              label={{ value: reference.label, fill: t.muted, fontSize: 11, position: horizontal ? "top" : "insideTopRight" }}
            />
          )}
          <Bar dataKey="value" fill={color} radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]} maxBarSize={horizontal ? 18 : 28} stroke={t.surface} strokeWidth={1} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export const pct = (v: number) => `${Math.round(v)}%`;
