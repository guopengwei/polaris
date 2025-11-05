import { cn } from "~/lib/utils";

interface SparklineProps {
  values: number[];
  className?: string;
  strokeWidth?: number;
  color?: string;
  ariaLabel?: string;
}

function hasValues(values: number[]): values is [number, ...number[]] {
  return values.length > 0;
}

function scaleY(value: number, min: number, max: number) {
  if (max - min === 0) {
    return 50;
  }
  return 100 - ((value - min) / (max - min)) * 100;
}

export function Sparkline({
  values,
  className,
  strokeWidth = 2,
  color = "currentColor",
  ariaLabel,
}: SparklineProps) {
  if (!hasValues(values)) {
    return (
      <div
        className={cn("h-full w-full rounded bg-muted", className)}
        aria-hidden="true"
      />
    );
  }

  const plottedValues = values as [number, ...number[]];

  const min = Math.min(...plottedValues);
  const max = Math.max(...plottedValues);
  const hasMultiplePoints = plottedValues.length > 1;
  const points = plottedValues
    .map((value, index) => {
      const x = hasMultiplePoints
        ? (index / (plottedValues.length - 1)) * 100
        : 50;
      const y = scaleY(value, min, max);
      return `${x},${y}`;
    })
    .join(" ");

  let lastValue = plottedValues[0];
  for (const value of plottedValues) {
    lastValue = value;
  }
  const lastX = hasMultiplePoints ? 100 : 50;
  const lastY = scaleY(lastValue, min, max);

  return (
    <svg
      viewBox="0 0 100 100"
      className={cn("h-full w-full", className)}
      preserveAspectRatio="none"
      role="img"
      aria-label={ariaLabel}
    >
      <polyline
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
      <circle
        cx={lastX}
        cy={lastY}
        r={strokeWidth * 1.5}
        fill={color}
        focusable="false"
      />
    </svg>
  );
}
