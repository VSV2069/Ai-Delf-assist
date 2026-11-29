"use client";

import { useId, useRef, useState } from "react";

import { cn } from "@/lib/utils/cn";

export interface ChartPoint {
  key: string;
  /** X label (date, week…). */
  label: string;
  value: number | null;
}

export interface TrendChartProps {
  kind: "column" | "line";
  /** Names the single series; also the table caption and the group label. */
  title: string;
  points: readonly ChartPoint[];
  /** Unit after each value ("min", "wpm", "s", "%"). */
  unit: string;
  decimals?: number;
  /** Fixed top of the scale (e.g. 100 for a share). */
  yMax?: number;
  /** A target drawn as a labelled line (e.g. 60 % speaking share). */
  reference?: { value: number; label: string };
  className?: string;
}

const PLOT_HEIGHT = 168;

/**
 * 0 and three to five clean steps above the largest value. `integer` scales
 * (counts, or values shown without decimals) never use fractional steps.
 */
export function niceTicks(max: number, integer = false): number[] {
  if (!(max > 0)) return [0, 1];
  const raw = max / 4;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  let step =
    [1, 2, 2.5, 5, 10].map((factor) => factor * magnitude).find((value) => value >= raw) ??
    10 * magnitude;
  if (integer) step = step < 1 ? 1 : step === 2.5 ? 2 : Math.ceil(step);
  const ticks: number[] = [];
  for (let value = 0; value < max + step * 0.999; value += step) {
    ticks.push(Math.round(value * 1000) / 1000);
  }
  return ticks;
}

function format(value: number, decimals: number): string {
  return value.toLocaleString("en-GB", {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

/**
 * Single-series trend chart (column or line), from stored data only.
 * Accessible: one tab stop, arrow keys move between points and a live region
 * reads the value; every value is also in the table view. Text uses text
 * tokens; only marks carry the brand hue.
 */
export function TrendChart({
  kind,
  title,
  points,
  unit,
  decimals = 0,
  yMax,
  reference,
  className,
}: TrendChartProps) {
  const id = useId();
  const plot = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const values = points.map((point) => point.value).filter((value) => value !== null);
  const ticks = niceTicks(Math.max(yMax ?? 0, reference?.value ?? 0, ...values, 0), decimals === 0);
  const top = yMax ?? ticks.at(-1)!;
  const n = points.length;
  const x = (index: number) => ((index + 0.5) / n) * 100;
  const y = (value: number) => 100 - (Math.min(value, top) / top) * 100;
  const text = (point: ChartPoint) =>
    point.value === null
      ? `${point.label}: no data`
      : `${point.label}: ${format(point.value, decimals)} ${unit}`;
  // Spaced back from the latest point, so the newest label always shows and none collide.
  const labelEvery = Math.max(1, Math.ceil(n / 6));
  const showLabel = (index: number) => (n - 1 - index) % labelEvery === 0;
  const last = points.findLastIndex((point) => point.value !== null);

  const indexAt = (clientX: number) => {
    const rect = plot.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return null;
    return Math.min(n - 1, Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * n)));
  };

  // Line segments break at missing values.
  const segments: { x: number; y: number }[][] = [];
  if (kind === "line") {
    let current: { x: number; y: number }[] = [];
    points.forEach((point, index) => {
      if (point.value === null) {
        if (current.length) segments.push(current);
        current = [];
      } else current.push({ x: x(index), y: y(point.value) });
    });
    if (current.length) segments.push(current);
  }

  const activePoint = active === null ? null : points[active];

  return (
    <figure className={cn("space-y-3", className)}>
      <div className="flex gap-2">
        {/* Y axis */}
        <div
          className="relative w-9 shrink-0 text-right"
          style={{ height: PLOT_HEIGHT }}
          aria-hidden
        >
          {ticks.map((tick) => (
            <span
              key={tick}
              className="tabular absolute right-0 -translate-y-1/2 text-[11px] text-muted-foreground"
              style={{ top: `${y(tick)}%` }}
            >
              {format(tick, decimals)}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div
            ref={plot}
            role="group"
            tabIndex={0}
            aria-label={`${title} (${unit}). Use the left and right arrow keys to read each value.`}
            aria-describedby={`${id}-live`}
            className="relative rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            style={{ height: PLOT_HEIGHT }}
            onPointerMove={(event) => setActive(indexAt(event.clientX))}
            onPointerLeave={() => setActive(null)}
            onBlur={() => setActive(null)}
            onKeyDown={(event) => {
              if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
              event.preventDefault();
              const delta = event.key === "ArrowRight" ? 1 : -1;
              setActive((value) =>
                Math.min(n - 1, Math.max(0, (value ?? (delta > 0 ? -1 : n)) + delta)),
              );
            }}
          >
            {/* Grid: hairline, solid, recessive. */}
            {ticks.map((tick) => (
              <div
                key={tick}
                aria-hidden
                className="absolute inset-x-0 border-t border-border"
                style={{ top: `${y(tick)}%` }}
              />
            ))}
            {reference ? (
              <div
                aria-hidden
                className="absolute inset-x-0 border-t border-foreground/40"
                style={{ top: `${y(reference.value)}%` }}
              >
                {/* Left edge: the latest value's label sits at the right. */}
                <span className="absolute left-0 -translate-y-full bg-card px-1 text-[11px] text-muted-foreground">
                  {reference.label}
                </span>
              </div>
            ) : null}

            {kind === "column"
              ? points.map((point, index) =>
                  point.value === null || point.value === 0 ? null : (
                    <div
                      key={point.key}
                      aria-hidden
                      className={cn(
                        "absolute bottom-0 -translate-x-1/2 rounded-t-[4px] bg-brand transition-opacity",
                        active !== null && active !== index && "opacity-60",
                      )}
                      style={{
                        left: `${x(index)}%`,
                        width: `min(24px, calc(${100 / n}% - 4px))`,
                        height: `${100 - y(point.value)}%`,
                      }}
                    />
                  ),
                )
              : null}

            {kind === "line" ? (
              <>
                {active !== null ? (
                  <div
                    aria-hidden
                    className="absolute inset-y-0 border-l border-muted-foreground/50"
                    style={{ left: `${x(active)}%` }}
                  />
                ) : null}
                <svg
                  aria-hidden
                  className="absolute inset-0 size-full overflow-visible"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  {segments.map((segment, index) =>
                    segment.length > 1 ? (
                      <polyline
                        key={index}
                        points={segment.map((p) => `${p.x},${p.y}`).join(" ")}
                        fill="none"
                        className="stroke-brand"
                        strokeWidth={2}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    ) : null,
                  )}
                </svg>
                {points.map((point, index) =>
                  point.value === null ? null : (
                    <span
                      key={point.key}
                      aria-hidden
                      className={cn(
                        "absolute size-2 -translate-1/2 rounded-full bg-brand ring-2 ring-card",
                        active === index && "size-3",
                      )}
                      style={{ left: `${x(index)}%`, top: `${y(point.value)}%` }}
                    />
                  ),
                )}
              </>
            ) : null}

            {/* Direct label on the latest value only. */}
            {last >= 0 && active === null ? (
              <span
                aria-hidden
                className="tabular absolute -translate-x-1/2 -translate-y-full pb-1.5 text-xs font-semibold text-foreground"
                style={{ left: `${x(last)}%`, top: `${y(points[last]!.value!)}%` }}
              >
                {format(points[last]!.value!, decimals)}
              </span>
            ) : null}

            {/* Tooltip: value leads, label follows. */}
            {activePoint ? (
              <div
                aria-hidden
                className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border bg-popover px-2.5 py-1.5 text-xs whitespace-nowrap shadow-sm"
                style={{ left: `clamp(3rem, ${x(active!)}%, calc(100% - 3rem))` }}
              >
                <span className="tabular block font-semibold text-foreground">
                  {activePoint.value === null
                    ? "No data"
                    : `${format(activePoint.value, decimals)} ${unit}`}
                </span>
                <span className="block text-muted-foreground">{activePoint.label}</span>
              </div>
            ) : null}
          </div>
          {/* X axis */}
          <div className="relative mt-1.5 h-4" aria-hidden>
            {points.map((point, index) =>
              showLabel(index) ? (
                <span
                  key={point.key}
                  className="absolute -translate-x-1/2 text-[11px] whitespace-nowrap text-muted-foreground"
                  style={{ left: `${x(index)}%` }}
                >
                  {point.label}
                </span>
              ) : null,
            )}
          </div>
        </div>
      </div>
      <p id={`${id}-live`} className="sr-only" aria-live="polite">
        {activePoint ? text(activePoint) : ""}
      </p>
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
          Show as table
        </summary>
        <table className="mt-2 w-full text-left text-sm">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="border-b text-muted-foreground">
              <th scope="col" className="py-1 font-medium">
                When
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                {unit}
              </th>
            </tr>
          </thead>
          <tbody>
            {points.map((point) => (
              <tr key={point.key} className="border-b last:border-0">
                <td className="py-1">{point.label}</td>
                <td className="tabular py-1 text-right">
                  {point.value === null ? "—" : format(point.value, decimals)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
