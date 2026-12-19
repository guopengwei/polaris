import { useState } from "react";
import type { Lab, Series } from "~/lib/v2/lab-series";
import { plot } from "./lab-sparkline";
import { useCopy } from "./language";

export const interval = (r: Lab) =>
  r.low == null && r.high == null ? "—" : `${r.low ?? "…"} – ${r.high ?? "…"}`;
export function LabChart({ series }: { series: Series }) {
  const { t } = useCopy();
  const [selected, setSelected] = useState("");
  const { points, band } = series;
  const item = points.find((r) => r.id === selected) ?? points.at(-1);
  if (!item) return null;
  const graph = plot(series);
  const label = (r: Lab) =>
    [
      r.date,
      `${r.token} ${r.unit}`,
      `${t("Range", "范围", "النطاق")} ${interval(r)}`,
      r.quote ?? t("Manual", "手动", "يدوي"),
    ].join(" · ");
  return (
    <div className="lab-graph">
      <div
        dir="ltr"
        className="plot"
        style={{ minWidth: Math.max(260, points.length * 40) }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 400 120"
          preserveAspectRatio="none"
        >
          {band && (
            <rect
              x="0"
              width="400"
              y={graph.y(band.high)}
              height={graph.y(band.low) - graph.y(band.high)}
              fill="currentColor"
              opacity=".12"
            />
          )}
          <polyline
            points={graph.line}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {points.map((r, i) => (
          <button
            type="button"
            key={r.id}
            style={{
              left: `${graph.coords[i]!.x / 4}%`,
              top: `${graph.coords[i]!.y / 1.2}%`,
            }}
            aria-label={label(r)}
            aria-pressed={r.id === item.id}
            onPointerEnter={() => setSelected(r.id)}
            onFocus={() => setSelected(r.id)}
            onClick={() => setSelected(r.id)}
          />
        ))}
      </div>
      <div dir="ltr" className="plot-dates">
        <time>{points[0]?.date}</time>
        <time>{points.at(-1)?.date}</time>
      </div>
      <p role="status">
        <bdi>{label(item)}</bdi>
      </p>
    </div>
  );
}
