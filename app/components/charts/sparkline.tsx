import { useId } from "react";

import { cn } from "~/lib/utils";

export type SparklinePoint = {
  value: number;
  label?: string;
  isFlagged?: boolean;
};

export interface SparklineProps {
  points: SparklinePoint[];
  width?: number;
  height?: number;
  thresholdMin?: number | null;
  thresholdMax?: number | null;
  className?: string;
  "aria-label"?: string;
}

const PADDING = 4;

export function Sparkline({
  points,
  width = 160,
  height = 48,
  thresholdMin,
  thresholdMax,
  className,
  "aria-label": ariaLabel,
}: SparklineProps) {
  const gradientId = useId();
  const palette = {
    destructive: "hsl(var(--destructive))",
    destructiveForeground: "hsl(var(--destructive-foreground))",
    primaryForeground: "hsl(var(--primary-foreground))",
  };

  if (!points.length) {
    return (
      <div
        className={cn(
          "flex h-12 items-center justify-center rounded border border-border/60 border-dashed text-muted-foreground text-xs",
          className,
        )}
      >
        No readings
      </div>
    );
  }

  const values = points.map((point) => point.value);
  const allThresholds = [
    thresholdMin ?? undefined,
    thresholdMax ?? undefined,
  ].filter((value): value is number => typeof value === "number");

  const minValue = Math.min(
    ...values,
    ...(allThresholds.length ? allThresholds : []),
  );
  const maxValue = Math.max(
    ...values,
    ...(allThresholds.length ? allThresholds : []),
  );
  const span = Math.max(maxValue - minValue, 1);

  const pathPoints = points.map((point, index) => {
    const x =
      points.length === 1
        ? width / 2
        : (index / (points.length - 1)) * (width - PADDING * 2) + PADDING;
    const normalized = span === 0 ? 0 : (point.value - minValue) / span; // normalized value between 0 and 1
    const y = height - PADDING - normalized * (height - PADDING * 2);

    return { x, y, point };
  });

  const pathD = pathPoints
    .map((entry, index) =>
      index === 0 ? `M ${entry.x} ${entry.y}` : `L ${entry.x} ${entry.y}`,
    )
    .join(" ");

  const lastEntry = pathPoints[pathPoints.length - 1];

  const computeThresholdY = (threshold: number) => {
    const normalized = span === 0 ? 0 : (threshold - minValue) / span;
    return height - PADDING - normalized * (height - PADDING * 2);
  };

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={ariaLabel}
      className={cn("text-primary", className)}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.32" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.05" />
        </linearGradient>
      </defs>

      {thresholdMin != null && (
        <line
          x1={PADDING}
          x2={width - PADDING}
          y1={computeThresholdY(thresholdMin)}
          y2={computeThresholdY(thresholdMin)}
          stroke="currentColor"
          strokeDasharray="4 4"
          strokeOpacity={0.35}
        />
      )}

      {thresholdMax != null && (
        <line
          x1={PADDING}
          x2={width - PADDING}
          y1={computeThresholdY(thresholdMax)}
          y2={computeThresholdY(thresholdMax)}
          stroke="currentColor"
          strokeDasharray="4 4"
          strokeOpacity={0.35}
        />
      )}

      <path
        d={`${pathD} L ${width - PADDING} ${height - PADDING} L ${PADDING} ${height - PADDING} Z`}
        fill={`url(#${gradientId})`}
        fillOpacity={0.18}
        stroke="none"
      />

      <path
        d={pathD}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {pathPoints.map(({ x, y, point }, index) => (
        <circle
          key={`${point.value}-${index}`}
          cx={x}
          cy={y}
          r={point.isFlagged ? 3.25 : 2.25}
          fill={point.isFlagged ? palette.destructive : "currentColor"}
          opacity={index === pathPoints.length - 1 ? 1 : 0.65}
        >
          {point.label ? (
            <title>
              {point.label}: {point.value}
            </title>
          ) : null}
        </circle>
      ))}

      {lastEntry ? (
        <circle
          cx={lastEntry.x}
          cy={lastEntry.y}
          r={lastEntry.point.isFlagged ? 4 : 3}
          fill={
            lastEntry.point.isFlagged
              ? palette.destructiveForeground
              : palette.primaryForeground
          }
          stroke={
            lastEntry.point.isFlagged ? palette.destructive : "currentColor"
          }
          strokeWidth={1.5}
        >
          {lastEntry.point.label ? (
            <title>
              Latest · {lastEntry.point.label}: {lastEntry.point.value}
            </title>
          ) : (
            <title>Latest value: {lastEntry.point.value}</title>
          )}
        </circle>
      ) : null}
    </svg>
  );
}
