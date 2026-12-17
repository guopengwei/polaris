import { useEffect, useMemo, useRef, useState } from "react";
import {
  assessLabResult,
  isOutsideRangeAssessment,
} from "~/lib/clinical/lab-results";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { formatTranslation } from "~/lib/i18n/format";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import {
  groupBiomarkerSeries,
  isNumericReading,
  type NumericReading,
  seriesLabel,
} from "~/lib/patient-insights/biomarker-series";
import {
  formatPatientDateDisplayText,
  isLowConfidenceUploadDate,
} from "~/lib/services/patient-dashboard/types";
import type { PatientBiomarkerReading } from "~/lib/services/patient-dashboard.server";

interface BiomarkerHistoryChartProps {
  data: PatientBiomarkerReading[];
}

function rangeText(reading: NumericReading) {
  const min = reading.referenceMin;
  const max = reading.referenceMax;
  if (min == null && max == null) return "";
  const range =
    min == null ? `≤ ${max}` : max == null ? `≥ ${min}` : `${min} – ${max}`;
  return `${range} ${reading.unit}`.trim();
}

function formatAxisNumber(value: number) {
  return Math.abs(value) >= 100
    ? Math.round(value).toString()
    : value.toFixed(1);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function parseObservedAt(value: string) {
  const normalized = value.includes("T") ? value : `${value}T00:00:00Z`;
  const timestamp = Date.parse(normalized);
  return Number.isNaN(timestamp) ? new Date(normalized) : new Date(timestamp);
}

export function BiomarkerHistoryChart({ data }: BiomarkerHistoryChartProps) {
  const copy = useTranslations().dashboard.biomarkers;
  const series = Object.entries(
    groupBiomarkerSeries(data.filter(isNumericReading)),
  );
  if (!series.length) return <p>{copy.assistantSummary.emptyNoNumeric}</p>;
  return (
    <>
      {series.map(([key, rows]) => (
        <SeriesChart key={key} data={rows} />
      ))}
    </>
  );
}

function SeriesChart({ data }: { data: NumericReading[] }) {
  const dictionary = useTranslations();
  const { language } = useI18n();
  const localeTag = getIntlLocaleTag(language);
  const { dateUnknown, uploadedDateDetailTemplate } =
    dictionary.dashboard.biomarkers;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerSize, setContainerSize] = useState({
    width: 0,
    height: 0,
  });
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const dateFormatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(localeTag, {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      });
    } catch {
      return new Intl.DateTimeFormat(getIntlLocaleTag(undefined), {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      });
    }
  }, [localeTag]);

  const axisDateFormatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(localeTag, {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      });
    } catch {
      return new Intl.DateTimeFormat(getIntlLocaleTag(undefined), {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      });
    }
  }, [localeTag]);

  const computed = useMemo(() => {
    const numericData = data.filter((reading) =>
      Number.isFinite(parseObservedAt(reading.observedAt).getTime()),
    );
    const knownDateData = numericData.filter(
      (reading) => !isLowConfidenceUploadDate(reading),
    );
    const plotsClinicalDates = knownDateData.length > 0;
    const sortedData = plotsClinicalDates
      ? [...knownDateData].sort(
          (a, b) =>
            parseObservedAt(a.observedAt).getTime() -
            parseObservedAt(b.observedAt).getTime(),
        )
      : [...numericData];

    const resolvedReferenceRange = (() => {
      const readingWithRange = sortedData.find(
        (reading) =>
          reading.referenceMin != null || reading.referenceMax != null,
      );
      const hasConsistentSourceRange =
        readingWithRange != null &&
        sortedData.every(
          (reading) =>
            reading.referenceMin === readingWithRange.referenceMin &&
            reading.referenceMax === readingWithRange.referenceMax,
        );
      if (readingWithRange && hasConsistentSourceRange) {
        return {
          min: readingWithRange.referenceMin ?? null,
          max: readingWithRange.referenceMax ?? null,
        };
      }

      return null;
    })();

    const chartData = sortedData.map((reading, index) => {
      const isAbnormal = isOutsideRangeAssessment(
        assessLabResult({
          resultType: reading.resultType,
          value: reading.value,
          referenceMin: reading.referenceMin,
          referenceMax: reading.referenceMax,
          isFlagged: reading.isFlagged,
        }),
      );

      const parsedDate = parseObservedAt(reading.observedAt);
      const lowConfidenceDateDetail = formatTranslation(
        uploadedDateDetailTemplate,
        { date: reading.observedAt },
      );
      const displayDate = formatPatientDateDisplayText(reading, {
        storedDate: reading.observedAt,
        formattedDate: dateFormatter.format(parsedDate),
        unknownLabel: dateUnknown,
        unknownDetail: lowConfidenceDateDetail,
      });
      const axisDateLabel = formatPatientDateDisplayText(reading, {
        storedDate: reading.observedAt,
        formattedDate: axisDateFormatter.format(parsedDate),
        unknownLabel: dateUnknown,
        unknownDetail: lowConfidenceDateDetail,
        includeDetail: false,
      });
      return {
        ...reading,
        date: plotsClinicalDates ? parsedDate.getTime() : index,
        displayDate,
        axisDateLabel,
        isAbnormal,
      };
    });

    const values = chartData
      .map((d) => d.value)
      .filter((v): v is number => v !== null);
    const referenceValues = chartData
      .flatMap((d) => [d.referenceMin, d.referenceMax])
      .filter((v): v is number => v !== null);
    if (resolvedReferenceRange?.min != null) {
      referenceValues.push(resolvedReferenceRange.min);
    }
    if (resolvedReferenceRange?.max != null) {
      referenceValues.push(resolvedReferenceRange.max);
    }
    const domainCandidates =
      values.length || referenceValues.length
        ? [...values, ...referenceValues]
        : [0, 1];
    const domainMin = Math.min(...domainCandidates);
    const domainMax = Math.max(...domainCandidates);
    const padding = (domainMax - domainMin) * 0.1 || 10;

    return {
      chartData,
      resolvedReferenceRange,
      domainMin,
      domainMax,
      padding,
    };
  }, [
    axisDateFormatter,
    data,
    dateFormatter,
    dateUnknown,
    uploadedDateDetailTemplate,
  ]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    if (typeof ResizeObserver === "undefined") {
      setContainerSize({
        width: element.clientWidth || 0,
        height: element.clientHeight || 0,
      });
      return;
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      setContainerSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      });
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const first = computed.chartData[0];
  if (!first) {
    return (
      <div className="flex h-[300px] items-center justify-center text-muted-foreground text-sm">
        {dictionary.dashboard.biomarkers.assistantSummary.emptyNoNumeric}
      </div>
    );
  }

  const hasAbnormalValues = computed.chartData.some(
    (point) => point.isAbnormal,
  );
  const lineClassName = hasAbnormalValues ? "text-destructive" : "text-primary";

  const width = containerSize.width;
  const height = containerSize.height;
  const paddingLeft = 48;
  const paddingRight = 24;
  const paddingTop = 16;
  const paddingBottom = 32;
  const plotWidth = Math.max(1, width - paddingLeft - paddingRight);
  const plotHeight = Math.max(1, height - paddingTop - paddingBottom);

  const xMin = computed.chartData[0]?.date ?? 0;
  const xMax = computed.chartData[computed.chartData.length - 1]?.date ?? xMin;
  const xMinLabel =
    computed.chartData[0]?.axisDateLabel ??
    axisDateFormatter.format(new Date(xMin));
  const xMaxLabel =
    computed.chartData[computed.chartData.length - 1]?.axisDateLabel ??
    axisDateFormatter.format(new Date(xMax));
  const xRange = xMax - xMin || 1;

  const yMin = computed.domainMin - computed.padding;
  const yMax = computed.domainMax + computed.padding;
  const yRange = yMax - yMin || 1;

  const scaleX = (value: number) =>
    paddingLeft + ((value - xMin) / xRange) * plotWidth;
  const scaleY = (value: number) =>
    paddingTop + (1 - (value - yMin) / yRange) * plotHeight;

  const points = computed.chartData.map((point) => {
    const value = point.value;
    return {
      ...point,
      value,
      x: scaleX(point.date),
      y: scaleY(value),
    };
  });

  const polylinePoints = points
    .map((point) => `${point.x},${point.y}`)
    .join(" ");

  const referenceMinY =
    computed.resolvedReferenceRange?.min != null
      ? scaleY(computed.resolvedReferenceRange.min)
      : null;
  const referenceMaxY =
    computed.resolvedReferenceRange?.max != null
      ? scaleY(computed.resolvedReferenceRange.max)
      : null;

  const referenceAreaY =
    referenceMinY != null && referenceMaxY != null
      ? Math.min(referenceMinY, referenceMaxY)
      : null;
  const referenceAreaHeight =
    referenceMinY != null && referenceMaxY != null
      ? Math.abs(referenceMinY - referenceMaxY)
      : null;

  const activePoint = activeIndex != null ? points[activeIndex] : null;
  const label = seriesLabel(first);
  const referenceLabel = dictionary.dashboard.biomarkers.table.referenceRange;

  return (
    <div ref={containerRef} className="relative h-[300px] w-full">
      {width > 0 && height > 0 ? (
        <>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-full w-full"
            role="img"
            aria-label={label}
          >
            <rect
              x={0}
              y={0}
              width={width}
              height={height}
              fill="transparent"
            />

            {referenceAreaY != null && referenceAreaHeight != null ? (
              <rect
                x={paddingLeft}
                y={referenceAreaY}
                width={plotWidth}
                height={referenceAreaHeight}
                className="fill-muted-foreground/15"
              />
            ) : null}

            {referenceMinY != null ? (
              <line
                x1={paddingLeft}
                x2={paddingLeft + plotWidth}
                y1={referenceMinY}
                y2={referenceMinY}
                className="stroke-muted-foreground/60"
                strokeDasharray="4 3"
                strokeWidth={1}
              />
            ) : null}

            {referenceMaxY != null ? (
              <line
                x1={paddingLeft}
                x2={paddingLeft + plotWidth}
                y1={referenceMaxY}
                y2={referenceMaxY}
                className="stroke-muted-foreground/60"
                strokeDasharray="4 3"
                strokeWidth={1}
              />
            ) : null}

            {!isLowConfidenceUploadDate(first) && (
              <polyline
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                points={polylinePoints}
                className={lineClassName}
              />
            )}

            {points.map((point, index) => {
              const isActive = index === activeIndex;
              const dotClassName = point.isAbnormal
                ? "text-destructive"
                : "text-primary";

              return (
                <circle
                  key={point.id}
                  cx={point.x}
                  cy={point.y}
                  r={isActive ? 6 : 4}
                  className={dotClassName}
                  stroke="currentColor"
                  strokeWidth={2}
                  fill={
                    isActive || point.isAbnormal
                      ? "currentColor"
                      : "transparent"
                  }
                />
              );
            })}

            <text
              x={paddingLeft}
              y={height - 12}
              textAnchor="start"
              className="fill-muted-foreground text-xs"
            >
              {xMinLabel}
            </text>
            <text
              x={paddingLeft + plotWidth}
              y={height - 12}
              textAnchor="end"
              className="fill-muted-foreground text-xs"
            >
              {xMaxLabel}
            </text>
            <text
              x={8}
              y={paddingTop + 4}
              textAnchor="start"
              className="fill-muted-foreground text-xs"
            >
              {formatAxisNumber(yMax)}
            </text>
            <text
              x={8}
              y={paddingTop + plotHeight}
              textAnchor="start"
              className="fill-muted-foreground text-xs"
            >
              {formatAxisNumber(yMin)}
            </text>
          </svg>

          <div className="absolute inset-0">
            {points.map((point, index) => {
              const range = rangeText(point);
              const dotAriaLabel = `${point.displayDate}: ${point.value} ${point.unit}${range ? `, ${referenceLabel}: ${range}` : ""}`;

              return (
                <button
                  key={point.id}
                  type="button"
                  className="absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-transparent outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  style={{ left: point.x, top: point.y }}
                  aria-label={dotAriaLabel}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(null)}
                  onFocus={() => setActiveIndex(index)}
                  onBlur={() => setActiveIndex(null)}
                  onClick={() =>
                    setActiveIndex((current) =>
                      current === index ? null : index,
                    )
                  }
                />
              );
            })}
          </div>

          {activePoint ? (
            <div
              className="pointer-events-none absolute z-app-overlay w-max max-w-[90vw] -translate-x-1/2 -translate-y-full sm:max-w-[18rem]"
              style={{
                left: clamp(activePoint.x, 48, width - 48),
                top: clamp(activePoint.y, 0, height),
              }}
            >
              <div className="rounded-lg border bg-background p-3 shadow-sm">
                <div className="mb-1 font-medium text-sm">
                  {activePoint.displayDate}
                </div>
                <div
                  className={`font-bold ${
                    activePoint.isAbnormal ? "text-destructive" : "text-primary"
                  }`}
                >
                  {activePoint.value} {activePoint.unit}
                </div>
                {rangeText(activePoint) ? (
                  <div className="text-muted-foreground text-xs">
                    {referenceLabel}: {rangeText(activePoint)}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <div
          className="h-full w-full rounded-md bg-muted/20"
          aria-hidden="true"
        />
      )}
    </div>
  );
}
