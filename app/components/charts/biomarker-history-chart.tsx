import { format, parseISO } from "date-fns";
import {
  CartesianGrid,
  type DotProps,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getBiomarkerReferenceRange } from "~/lib/clinical/biomarkers";
import { useTranslations } from "~/lib/i18n/context";
import type { PatientBiomarkerReading } from "~/lib/services/patient-dashboard.server";

interface BiomarkerHistoryChartProps {
  data: PatientBiomarkerReading[];
  unit?: string;
  referenceMin?: number | null;
  referenceMax?: number | null;
}

export function BiomarkerHistoryChart({
  data,
  unit,
  referenceMin,
  referenceMax,
}: BiomarkerHistoryChartProps) {
  const dictionary = useTranslations();

  const numericData = data.filter(
    (reading) =>
      typeof reading.value === "number" && Number.isFinite(reading.value),
  );

  if (numericData.length === 0) {
    return (
      <div className="flex h-[300px] items-center justify-center text-muted-foreground text-sm">
        {dictionary.dashboard.biomarkers.assistantSummary.emptyNoNumeric}
      </div>
    );
  }

  const parseObservedAt = (value: string) => {
    const normalized = value.includes("T") ? value : `${value}T00:00:00Z`;
    const parsed = parseISO(normalized);
    return Number.isNaN(parsed.getTime()) ? new Date(normalized) : parsed;
  };

  // Sort data by date ascending
  const sortedData = [...numericData].sort(
    (a, b) =>
      parseObservedAt(a.observedAt).getTime() -
      parseObservedAt(b.observedAt).getTime(),
  );

  const resolvedReferenceRange = (() => {
    if (referenceMin != null || referenceMax != null) {
      return {
        min: referenceMin ?? null,
        max: referenceMax ?? null,
      };
    }

    const readingWithRange = sortedData.find(
      (reading) => reading.referenceMin != null || reading.referenceMax != null,
    );
    if (readingWithRange) {
      return {
        min: readingWithRange.referenceMin ?? null,
        max: readingWithRange.referenceMax ?? null,
      };
    }

    const biomarkerName = sortedData[0]?.biomarker;
    if (biomarkerName) {
      const fallbackRange = getBiomarkerReferenceRange(biomarkerName);
      if (fallbackRange) {
        return {
          min: fallbackRange.min,
          max: fallbackRange.max,
        };
      }
    }

    return null;
  })();

  // Format dates for display and mark abnormal values
  const chartData = sortedData.map((reading) => {
    const effectiveReferenceMin =
      reading.referenceMin ?? resolvedReferenceRange?.min ?? null;
    const effectiveReferenceMax =
      reading.referenceMax ?? resolvedReferenceRange?.max ?? null;

    const isAbnormal =
      reading.isFlagged ||
      (reading.value !== null &&
        ((effectiveReferenceMin != null &&
          reading.value < effectiveReferenceMin) ||
          (effectiveReferenceMax != null &&
            reading.value > effectiveReferenceMax)));

    const parsedDate = parseObservedAt(reading.observedAt);
    return {
      ...reading,
      referenceMin: effectiveReferenceMin,
      referenceMax: effectiveReferenceMax,
      date: parsedDate.getTime(),
      displayDate: format(parsedDate, "MMM d, yyyy"),
      isAbnormal,
    };
  });

  // Calculate domain for Y-axis to add some padding
  const values = chartData
    .map((d) => d.value)
    .filter((v): v is number => v !== null);
  const referenceValues = chartData
    .flatMap((d) => [d.referenceMin, d.referenceMax])
    .filter((v): v is number => v !== null);
  const domainCandidates =
    values.length || referenceValues.length
      ? [...values, ...referenceValues]
      : [0, 1];
  const domainMin = Math.min(...domainCandidates);
  const domainMax = Math.max(...domainCandidates);

  const padding = (domainMax - domainMin) * 0.1 || 10; // 10% padding or default 10

  // Custom dot renderer to show red dots for abnormal values
  const renderDot = (props: DotProps) => {
    const { cx, cy } = props;
    const payload = props as unknown as { isAbnormal?: boolean };
    const isAbnormal = payload.isAbnormal;
    const className = isAbnormal ? "text-destructive" : "text-primary";

    return (
      <circle
        cx={cx}
        cy={cy}
        r={4}
        className={className}
        stroke="currentColor"
        strokeWidth={2}
        fill={isAbnormal ? "currentColor" : "transparent"}
      />
    );
  };

  // Determine if any values are abnormal to change line color
  const hasAbnormalValues = chartData.some((d) => d.isAbnormal);

  const lineClassName = hasAbnormalValues ? "text-destructive" : "text-primary";

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={chartData}
          margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="date"
            type="number"
            domain={["dataMin", "dataMax"]}
            tickFormatter={(tick) => format(new Date(tick), "MMM d")}
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
            tickMargin={10}
          />
          <YAxis
            domain={[domainMin - padding, domainMax + padding]}
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
            tickFormatter={(val) =>
              Math.abs(val) >= 100 ? Math.round(val).toString() : val.toFixed(1)
            }
            width={40}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload;
                const displayUnit = unit ?? data.unit ?? "";
                return (
                  <div className="rounded-lg border bg-background p-3 shadow-sm">
                    <div className="mb-1 font-medium text-sm">
                      {data.displayDate}
                    </div>
                    <div
                      className={`font-bold ${
                        data.isAbnormal ? "text-destructive" : "text-primary"
                      }`}
                    >
                      {data.value} {displayUnit}
                    </div>
                    {data.referenceMin != null && data.referenceMax != null && (
                      <div className="text-muted-foreground text-xs">
                        {dictionary.dashboard.biomarkers.table.referenceRange}:{" "}
                        {data.referenceMin} - {data.referenceMax}
                      </div>
                    )}
                  </div>
                );
              }
              return null;
            }}
          />
          {resolvedReferenceRange?.min != null &&
            resolvedReferenceRange?.max != null && (
              <ReferenceArea
                y1={resolvedReferenceRange.min}
                y2={resolvedReferenceRange.max}
                fill="currentColor"
                fillOpacity={0.2}
                strokeOpacity={0}
                className="text-muted-foreground"
                label={{
                  value: dictionary.dashboard.biomarkers.table.referenceRange,
                  position: "insideLeft",
                  fontSize: 10,
                }}
              />
            )}
          {resolvedReferenceRange?.min != null && (
            <ReferenceLine
              y={resolvedReferenceRange.min}
              stroke="currentColor"
              strokeDasharray="3 3"
              className="text-muted-foreground"
            />
          )}
          {resolvedReferenceRange?.max != null && (
            <ReferenceLine
              y={resolvedReferenceRange.max}
              stroke="currentColor"
              strokeDasharray="3 3"
              className="text-muted-foreground"
            />
          )}
          <Line
            type="monotone"
            dataKey="value"
            stroke="currentColor"
            strokeWidth={2}
            className={lineClassName}
            connectNulls
            dot={renderDot as never}
            activeDot={{
              r: 6,
              className: lineClassName,
              stroke: "currentColor",
              fill: "currentColor",
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
