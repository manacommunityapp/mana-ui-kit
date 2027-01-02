import { useId, useState } from "react";
import { formatAnalyticsValue, type AnalyticsUnitValue } from "../lib/analyticsFormat";

export interface AnalyticsChartSeriesPoint {
  label: string;
  values: readonly number[];
}

export interface AnalyticsChartData {
  key: string;
  title: string;
  type: "LINE" | "BAR" | "DONUT" | "FUNNEL";
  unit: AnalyticsUnitValue;
  series: readonly string[];
  points: readonly AnalyticsChartSeriesPoint[];
}

export interface AnalyticsChartViewProps {
  chart: AnalyticsChartData;
}

const SERIES_COLORS = [
  "var(--mana-accent, #4f46e5)",
  "var(--mana-success, #10b981)",
  "var(--mana-warning, #f59e0b)",
  "var(--mana-info, #06b6d4)",
  "var(--mana-danger, #dc2626)",
];

const FUNNEL_COLORS = [
  "var(--mana-accent, #4f46e5)",
  "#7c3aed",
  "var(--mana-info, #06b6d4)",
  "var(--mana-success, #10b981)",
  "var(--mana-warning, #f59e0b)",
];

const MAX_DONUT_SLICES = SERIES_COLORS.length;

function formatPointLabel(label: string): string {
  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(label);
  if (!match) return label;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3] ?? 1));
  return date.toLocaleDateString("en-IN", match[3] ? { day: "numeric", month: "short" } : { month: "short", year: "numeric" });
}

function ChartLegend({ series }: { series: readonly string[] }) {
  if (series.length <= 1) return null;
  return (
    <ul className="flex flex-wrap gap-3 text-xs text-[var(--muted-foreground)]">
      {series.map((name, index) => (
        <li key={name} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: SERIES_COLORS[index % SERIES_COLORS.length] }}
          />
          <span>{name}</span>
        </li>
      ))}
    </ul>
  );
}

function DonutChart({ chart }: { chart: AnalyticsChartData }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const slices = chart.points.map((point, index) => ({
    label: formatPointLabel(point.label),
    value: Math.max(0, Number(point.values[0] ?? 0)),
    color: SERIES_COLORS[index % SERIES_COLORS.length],
  }));
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  if (total <= 0) {
    return <p className="py-10 text-center text-sm text-[var(--muted-foreground)]">Nothing recorded in this period</p>;
  }

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const focused = activeIndex !== null ? slices[activeIndex] : null;
  const centerPrimary = focused ? formatAnalyticsValue(focused.value, chart.unit) : formatAnalyticsValue(total, chart.unit);
  const centerCaption = focused ? `${((focused.value / total) * 100).toFixed(1)}%` : "Total";

  return (
    <div role="img" aria-label={chart.title} className="flex flex-col items-center gap-5 sm:flex-row">
      <svg viewBox="0 0 140 140" className="h-44 w-44 shrink-0" aria-hidden="true">
        <g transform="rotate(-90 70 70)">
          {slices.map((slice, index) => {
            const length = (slice.value / total) * circumference;
            const dashOffset = -offset;
            offset += length;
            const dimmed = activeIndex !== null && activeIndex !== index;
            return (
              <circle
                key={slice.label}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth={activeIndex === index ? "25" : "21"}
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={dashOffset}
                className="cursor-pointer transition-all duration-150"
                style={{ opacity: dimmed ? 0.35 : 1 }}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
              />
            );
          })}
        </g>
        <text x="70" y="64" textAnchor="middle" className="fill-[var(--muted-foreground)] text-[10px] font-medium">
          {centerCaption}
        </text>
        <text x="70" y="80" textAnchor="middle" className="fill-[var(--foreground)] text-xs font-bold tabular-nums">
          {centerPrimary}
        </text>
      </svg>
      <ul className="min-w-0 w-full flex-1 space-y-1.5 text-xs">
        {slices.map((slice, index) => {
          const share = ((slice.value / total) * 100).toFixed(1);
          const isActive = activeIndex === index;
          return (
            <li key={slice.label}>
              <button
                type="button"
                onMouseEnter={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
                onFocus={() => setActiveIndex(index)}
                onBlur={() => setActiveIndex(null)}
                className={`flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1 text-left transition-colors ${
                  isActive ? "bg-[var(--muted)]" : "hover:bg-[var(--muted)]/60"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: slice.color }} />
                  <span className="truncate font-medium text-[var(--foreground)]">{slice.label}</span>
                </span>
                <span className="shrink-0 tabular-nums text-[var(--muted-foreground)]">
                  <span className="font-semibold text-[var(--foreground)]">{formatAnalyticsValue(slice.value, chart.unit)}</span>
                  <span className="ml-1.5 text-[11px]">({share}%)</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SteppedFunnelChart({ chart }: { chart: AnalyticsChartData }) {
  const steps = chart.points.map((point, index) => ({
    label: formatPointLabel(point.label),
    value: Math.max(0, Number(point.values[0] ?? 0)),
    color: FUNNEL_COLORS[index % FUNNEL_COLORS.length],
  }));
  const topValue = Math.max(1, steps[0]?.value ?? 0);
  const lastValue = steps[steps.length - 1]?.value ?? 0;
  const endToEndPct = topValue > 0 ? ((lastValue / topValue) * 100).toFixed(1) : "0.0";

  return (
    <div role="img" aria-label={chart.title} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[var(--muted-foreground)]">Stage-to-stage retention</span>
        <span className="rounded-full bg-[var(--mana-accent-soft,rgba(79,70,229,0.1))] px-2.5 py-0.5 font-semibold tabular-nums text-[var(--primary)]">
          {endToEndPct}% end-to-end
        </span>
      </div>
      <div className="space-y-2.5">
        {steps.map((step, index) => {
          const widthPct = Math.max(step.value > 0 ? 6 : 0, Math.min(100, (step.value / topValue) * 100));
          const prev = index > 0 ? steps[index - 1].value : step.value;
          const stepPct = index === 0 ? "100%" : prev > 0 ? `${((step.value / prev) * 100).toFixed(1)}%` : "0%";
          const drop = index > 0 && prev > step.value ? prev - step.value : 0;
          return (
            <div key={step.label} className="space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--foreground)]">
                  {index + 1}. {step.label}
                </span>
                <span className="tabular-nums text-[var(--muted-foreground)]">
                  <strong className="font-semibold text-[var(--foreground)]">
                    {formatAnalyticsValue(step.value, chart.unit)}
                  </strong>
                  <span className="ml-1.5">· {stepPct}</span>
                  {drop > 0 ? (
                    <span className="ml-1.5 text-[11px] text-[var(--mana-danger,#dc2626)]">
                      (−{formatAnalyticsValue(drop, chart.unit)})
                    </span>
                  ) : null}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--muted)]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${widthPct}%`, backgroundColor: step.color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function HorizontalBars({ chart }: { chart: AnalyticsChartData }) {
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const maxValue = Math.max(
    1,
    ...chart.points.flatMap((point) => chart.series.map((_, index) => Math.max(0, Number(point.values[index] ?? 0)))),
  );
  const singleSeriesTotal =
    chart.series.length === 1
      ? chart.points.reduce((sum, point) => sum + Math.max(0, Number(point.values[0] ?? 0)), 0)
      : 0;

  return (
    <div role="img" aria-label={chart.title} className="space-y-3">
      <ChartLegend series={chart.series} />
      <div className="space-y-2">
        {chart.points.map((point) => {
          const formattedLabel = formatPointLabel(point.label);
          const isHovered = hoveredLabel === point.label;
          const v0 = Math.max(0, Number(point.values[0] ?? 0));
          const shareSuffix =
            singleSeriesTotal > 0 ? ` (${((v0 / singleSeriesTotal) * 100).toFixed(1)}%)` : "";
          return (
            <div
              key={point.label}
              onMouseEnter={() => setHoveredLabel(point.label)}
              onMouseLeave={() => setHoveredLabel(null)}
              className={`space-y-1 rounded-lg px-2 py-1 transition-colors ${isHovered ? "bg-[var(--muted)]/60" : ""}`}
            >
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="truncate font-medium text-[var(--foreground)]">{formattedLabel}</span>
                <span className="shrink-0 tabular-nums text-[var(--muted-foreground)]">
                  {chart.series.map((_, index) => formatAnalyticsValue(point.values[index] ?? 0, chart.unit)).join(" · ")}
                  {shareSuffix}
                </span>
              </div>
              <div className="space-y-1">
                {chart.series.map((seriesName, index) => {
                  const raw = Math.max(0, Number(point.values[index] ?? 0));
                  const widthPct = Math.max(raw > 0 ? 2 : 0, Math.min(100, (raw / maxValue) * 100));
                  return (
                    <div key={seriesName} className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--muted)]">
                      <div
                        className="h-full rounded-full transition-all duration-200"
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: SERIES_COLORS[index % SERIES_COLORS.length],
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function pickTickIndexes(count: number): number[] {
  if (count <= 1) return [0];
  if (count === 2) return [0, 1];
  if (count <= 5) return Array.from({ length: count }, (_, i) => i);
  const mid = Math.floor((count - 1) / 2);
  const q1 = Math.floor(mid / 2);
  const q3 = mid + Math.floor((count - 1 - mid) / 2);
  return Array.from(new Set([0, q1, mid, q3, count - 1]));
}

function LineChartSvg({ chart }: { chart: AnalyticsChartData }) {
  const gradientId = useId();
  const count = chart.points.length;
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const width = 560;
  const height = 228;
  const padLeft = 62;
  const padRight = 18;
  const padTop = 14;
  const padBottom = 32;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const allValues = chart.points.flatMap((point) => chart.series.map((_, index) => Number(point.values[index] ?? 0)));
  const maxValue = Math.max(1, ...allValues);

  const xAt = (index: number) => (count <= 1 ? padLeft + plotWidth / 2 : padLeft + (index / (count - 1)) * plotWidth);
  const yAt = (value: number) => padTop + plotHeight - (Math.max(0, value) / maxValue) * plotHeight;

  const tickValues = [maxValue, maxValue * 0.75, maxValue * 0.5, maxValue * 0.25, 0];
  const labelIndexes = pickTickIndexes(count);
  const displayIndex = activeIndex !== null ? activeIndex : count - 1;
  const activePoint = chart.points[displayIndex];

  const primaryPointsAttr = chart.points
    .map((point, index) => `${xAt(index).toFixed(1)},${yAt(Number(point.values[0] ?? 0)).toFixed(1)}`)
    .join(" ");
  const areaPoints =
    count > 1
      ? `${xAt(0).toFixed(1)},${(padTop + plotHeight).toFixed(1)} ${primaryPointsAttr} ${xAt(count - 1).toFixed(1)},${(padTop + plotHeight).toFixed(1)}`
      : "";

  return (
    <div role="img" aria-label={chart.title} className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ChartLegend series={chart.series} />
        {activePoint ? (
          <div className="ml-auto flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--muted)]/50 px-2.5 py-1 text-xs tabular-nums">
            <span className="font-semibold text-[var(--foreground)]">
              {formatPointLabel(activePoint.label)}
              {activeIndex === null ? " (Latest)" : ""}
            </span>
            {chart.series.map((seriesName, idx) => (
              <span key={seriesName} className="flex items-center gap-1 text-[var(--muted-foreground)]">
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: SERIES_COLORS[idx % SERIES_COLORS.length] }}
                />
                <span>{chart.series.length > 1 ? `${seriesName}: ` : ""}</span>
                <strong className="font-semibold text-[var(--foreground)]">
                  {formatAnalyticsValue(activePoint.values[idx] ?? 0, chart.unit)}
                </strong>
              </span>
            ))}
          </div>
        ) : null}
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-56 w-full select-none"
        aria-hidden="true"
        onMouseLeave={() => setActiveIndex(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={SERIES_COLORS[0]} stopOpacity="0.22" />
            <stop offset="100%" stopColor={SERIES_COLORS[0]} stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {tickValues.map((tick, index) => {
          const y = yAt(tick);
          return (
            <g key={index}>
              <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="var(--border)" strokeDasharray={index === tickValues.length - 1 ? undefined : "3 3"} />
              <text x={padLeft - 8} y={y + 3.5} textAnchor="end" className="fill-[var(--muted-foreground)] text-[10px] tabular-nums">
                {formatAnalyticsValue(Math.round(tick * 10) / 10, chart.unit)}
              </text>
            </g>
          );
        })}
        {areaPoints ? <polygon fill={`url(#${gradientId})`} points={areaPoints} /> : null}
        {chart.series.map((seriesName, seriesIndex) => {
          const color = SERIES_COLORS[seriesIndex % SERIES_COLORS.length];
          const pointsAttr = chart.points
            .map((point, index) => `${xAt(index).toFixed(1)},${yAt(Number(point.values[seriesIndex] ?? 0)).toFixed(1)}`)
            .join(" ");
          return count === 1 ? (
            <circle
              key={seriesName}
              cx={xAt(0)}
              cy={yAt(Number(chart.points[0].values[seriesIndex] ?? 0))}
              r="4.5"
              fill={color}
            />
          ) : (
            <polyline
              key={seriesName}
              fill="none"
              stroke={color}
              strokeWidth={seriesIndex === 0 ? "2.5" : "2"}
              strokeDasharray={seriesIndex === 1 && chart.series.length === 2 ? "5 4" : undefined}
              strokeLinejoin="round"
              strokeLinecap="round"
              points={pointsAttr}
            />
          );
        })}
        {activeIndex !== null ? (
          <g>
            <line
              x1={xAt(activeIndex)}
              y1={padTop}
              x2={xAt(activeIndex)}
              y2={padTop + plotHeight}
              stroke="var(--mana-accent, #4f46e5)"
              strokeDasharray="3 3"
              strokeOpacity="0.6"
            />
            {chart.series.map((seriesName, seriesIndex) => (
              <circle
                key={seriesName}
                cx={xAt(activeIndex)}
                cy={yAt(Number(chart.points[activeIndex].values[seriesIndex] ?? 0))}
                r="4.5"
                fill="var(--card, #ffffff)"
                stroke={SERIES_COLORS[seriesIndex % SERIES_COLORS.length]}
                strokeWidth="2.5"
              />
            ))}
          </g>
        ) : null}
        {count > 0
          ? chart.points.map((point, index) => {
              const bandWidth = count <= 1 ? plotWidth : plotWidth / count;
              const bandX = count <= 1 ? padLeft : Math.max(padLeft, xAt(index) - bandWidth / 2);
              return (
                <rect
                  key={point.label}
                  x={bandX}
                  y={padTop}
                  width={Math.min(bandWidth, padLeft + plotWidth - bandX)}
                  height={plotHeight}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setActiveIndex(index)}
                />
              );
            })
          : null}
        {labelIndexes.map((index) => (
          <text
            key={index}
            x={xAt(index)}
            y={height - 8}
            textAnchor={index === 0 ? "start" : index === count - 1 ? "end" : "middle"}
            className="fill-[var(--muted-foreground)] text-[10px]"
          >
            {formatPointLabel(chart.points[index].label)}
          </text>
        ))}
      </svg>
    </div>
  );
}

/** Renders an Analytics Hub LINE, BAR, DONUT, or FUNNEL chart without external charting dependencies. */
export function AnalyticsChartView({ chart }: AnalyticsChartViewProps) {
  const hasValues = chart.points.some((point) => point.values.some((value) => value !== 0));
  if (!hasValues) {
    return <p className="py-10 text-center text-sm text-[var(--muted-foreground)]">Nothing recorded in this period</p>;
  }
  const useDonut = chart.type === "DONUT" && chart.points.length <= MAX_DONUT_SLICES;
  if (useDonut) return <DonutChart chart={chart} />;
  if (chart.type === "FUNNEL") return <SteppedFunnelChart chart={chart} />;
  if (chart.type === "LINE") return <LineChartSvg chart={chart} />;
  return <HorizontalBars chart={chart} />;
}
