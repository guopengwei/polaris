import type { Series } from "~/lib/v2/lab-series";
export function plot({ points, band }: Series) {
  const dates = points.map((p) => Date.parse(p.date!));
  const values = points.map((p) => p.value!);
  const min = Math.min(...values, band?.low ?? Number.POSITIVE_INFINITY);
  const max = Math.max(...values, band?.high ?? Number.NEGATIVE_INFINITY);
  const y = (value: number) =>
    min === max ? 60 : 108 - 96 * ((value - min) / (max - min));
  const coords = values.map((value, i) => ({
    x: 16 + (368 * (dates[i]! - dates[0]!)) / (dates.at(-1)! - dates[0]!),
    y: y(value),
  }));
  return { coords, y, line: coords.map((p) => `${p.x},${p.y}`).join(" ") };
}
export function LabSparkline({ series }: { series: Series }) {
  if (!series.points.length) return null;
  return (
    <svg aria-hidden="true" className="spark" viewBox="0 0 400 120">
      <polyline
        points={plot(series).line}
        fill="none"
        stroke="currentColor"
        strokeWidth="7"
      />
    </svg>
  );
}
