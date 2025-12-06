import { format, parseISO } from "date-fns";

import { normalizeBiomarkerName } from "~/lib/clinical/biomarkers";

import type {
  PatientBiomarkerReading,
  PatientSelfReport,
} from "~/lib/services/patient-dashboard.server";

export type SummaryTone = "info" | "warning" | "critical";

export type BiomarkerSummary = {
  summary: string;
  tone: SummaryTone;
  updatedAt: string | null;
  flaggedCount: number;
  trackedCount: number;
};

export type SelfReportSummary = {
  summary: string;
  tone: SummaryTone;
  updatedAt: string | null;
  entriesCount: number;
  categoriesCount: number;
  highSeverityCount: number;
};

export function composeBiomarkerSummary(
  readings: PatientBiomarkerReading[],
): BiomarkerSummary {
  const normalisedReadings = readings.map((reading) => ({
    ...reading,
    normalizedBiomarker: normalizeBiomarkerName(reading.biomarker),
  }));

  const numericReadings = normalisedReadings.filter(
    (r) => r.resultType === "numeric" && r.value !== null,
  ) as (PatientBiomarkerReading & {
    value: number;
    normalizedBiomarker: string;
  })[];

  const sortedDesc = numericReadings
    .slice()
    .sort((a, b) => (a.observedAt < b.observedAt ? 1 : -1));
  const latest = sortedDesc[0];
  const trackedCount = new Set(
    normalisedReadings.map((reading) => reading.normalizedBiomarker),
  ).size;

  if (!latest) {
    const summary =
      trackedCount > 0
        ? "No numeric biomarker trends to display. Add a lab value with a number to see trends."
        : "No biomarker readings captured yet. Add your first lab value so the assistant can surface trends and alerts.";
    return {
      summary,
      tone: "warning",
      updatedAt: null,
      flaggedCount: 0,
      trackedCount,
    };
  }
  const flagged = numericReadings.filter((reading) => reading.isFlagged);
  const latestFlagged = flagged
    .slice()
    .sort((a, b) => (a.observedAt < b.observedAt ? 1 : -1))[0];

  const latestDate = latest ? formatBiomarkerDate(latest.observedAt) : null;

  if (flagged.length > 0 && latestFlagged) {
    const flaggedDate = formatBiomarkerDate(latestFlagged.observedAt);
    const unit = latestFlagged.unit ? ` ${latestFlagged.unit}` : "";
    const summary = `Polaris flagged ${flagged.length} biomarker${
      flagged.length === 1 ? "" : "s"
    }. ${latestFlagged.normalizedBiomarker} measured ${latestFlagged.value}${unit}${
      flaggedDate ? ` on ${flaggedDate}` : ""
    }.`;
    return {
      summary,
      tone: "critical",
      updatedAt: `${latest.observedAt}T00:00:00Z`,
      flaggedCount: flagged.length,
      trackedCount,
    };
  }

  const unit = latest.unit ? ` ${latest.unit}` : "";
  const trackedPrefix =
    numericReadings.length === 1
      ? "This biomarker is"
      : `All ${numericReadings.length} numeric biomarkers are`;
  const summary = `${trackedPrefix} trending within range. Latest ${latest.normalizedBiomarker} recorded ${latest.value}${unit}${
    latestDate ? ` on ${latestDate}` : ""
  }.`;

  return {
    summary,
    tone: "info",
    updatedAt: `${latest.observedAt}T00:00:00Z`,
    flaggedCount: flagged.length,
    trackedCount,
  };
}

export function composeSelfReportSummary(
  reports: PatientSelfReport[],
): SelfReportSummary {
  const sorted = reports
    .slice()
    .sort((a, b) => (a.recordedAt < b.recordedAt ? 1 : -1));
  const latest = sorted[0];
  if (!latest) {
    return {
      summary:
        "No self reports captured yet. Share a quick note so the assistant can surface patterns for your care team.",
      tone: "warning",
      updatedAt: null,
      entriesCount: 0,
      categoriesCount: 0,
      highSeverityCount: 0,
    };
  }
  const latestDate = formatSelfReportRecordedDate(latest.recordedAt);

  const severeLevels = new Set(["severe", "critical"]);
  const moderateLevels = new Set(["moderate"]);
  const highSeverityCount = reports.filter((report) =>
    severeLevels.has((report.severity ?? "").toLowerCase()),
  ).length;
  const moderateCount = reports.filter((report) =>
    moderateLevels.has((report.severity ?? "").toLowerCase()),
  ).length;
  const categoriesCount = new Set(reports.map((report) => report.category))
    .size;

  let tone: SummaryTone = "info";
  if (highSeverityCount > 0) {
    tone = "critical";
  } else if (moderateCount > 0) {
    tone = "warning";
  }

  const severityLabel = latest.severity
    ? ` (${capitalize(latest.severity)})`
    : "";
  const headlineSymptom = latest.symptom ? ` about ${latest.symptom}` : "";

  const summary = `Latest ${latest.category}${severityLabel}${headlineSymptom}${
    latestDate ? ` recorded ${latestDate}` : ""
  }. ${reports.length} note${reports.length === 1 ? "" : "s"} logged overall.`;

  return {
    summary,
    tone,
    updatedAt: latest.recordedAt,
    entriesCount: reports.length,
    categoriesCount,
    highSeverityCount,
  };
}

export function formatSelfReportRecordedDate(recordedAt: string) {
  const parsed = parseISO(recordedAt);
  if (Number.isNaN(parsed.getTime())) {
    return recordedAt;
  }
  return format(parsed, "PPP");
}

export function formatBiomarkerDate(observedAt: string) {
  const parsed = parseISO(`${observedAt}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return observedAt;
  }
  return format(parsed, "PPP");
}

export function capitalize(value: string) {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}
