import type { PatientSelfReport } from "~/lib/services/patient-dashboard.server";

import { capitalize, formatSelfReportRecordedDate } from "./date-format";

export type SummaryTone = "info" | "warning" | "critical";
export { capitalize, formatSelfReportRecordedDate } from "./date-format";

export type SelfReportSummary = {
  summary: string;
  tone: SummaryTone;
  updatedAt: string | null;
  entriesCount: number;
  categoriesCount: number;
  highSeverityCount: number;
};

export type SelfReportSummaryCopy = {
  empty: string;
  severityLabelTemplate: string;
  symptomLabelTemplate: string;
  dateLabelTemplate: string;
  summaryOneTemplate: string;
  summaryManyTemplate: string;
};

const defaultSelfReportSummaryCopy: SelfReportSummaryCopy = {
  empty:
    "No self reports captured yet. Share a quick note so the assistant can surface patterns for your care team.",
  severityLabelTemplate: " ({severity})",
  symptomLabelTemplate: " about {symptom}",
  dateLabelTemplate: " recorded {date}",
  summaryOneTemplate:
    "Latest {category}{severityLabel}{symptomLabel}{dateLabel}. 1 note logged overall.",
  summaryManyTemplate:
    "Latest {category}{severityLabel}{symptomLabel}{dateLabel}. {count} notes logged overall.",
};

export function composeSelfReportSummary(
  reports: PatientSelfReport[],
  options?: {
    copy?: SelfReportSummaryCopy;
    language?: string;
  },
): SelfReportSummary {
  const copy = options?.copy ?? defaultSelfReportSummaryCopy;
  const language = options?.language;
  const sorted = reports
    .slice()
    .sort((a, b) => (a.recordedAt < b.recordedAt ? 1 : -1));
  const latest = sorted[0];
  if (!latest) {
    return {
      summary: copy.empty,
      tone: "warning",
      updatedAt: null,
      entriesCount: 0,
      categoriesCount: 0,
      highSeverityCount: 0,
    };
  }

  const latestDate = formatSelfReportRecordedDate(latest.recordedAt, {
    language,
  });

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
    ? copy.severityLabelTemplate.replace(
        "{severity}",
        capitalize(latest.severity),
      )
    : "";
  const symptomLabel = latest.symptom
    ? copy.symptomLabelTemplate.replace("{symptom}", latest.symptom)
    : "";
  const dateLabel = latestDate
    ? copy.dateLabelTemplate.replace("{date}", latestDate)
    : "";
  const template =
    reports.length === 1 ? copy.summaryOneTemplate : copy.summaryManyTemplate;
  const summary = template
    .replace("{category}", latest.category)
    .replace("{severityLabel}", severityLabel)
    .replace("{symptomLabel}", symptomLabel)
    .replace("{dateLabel}", dateLabel)
    .replace("{count}", String(reports.length));

  return {
    summary,
    tone,
    updatedAt: latest.recordedAt,
    entriesCount: reports.length,
    categoriesCount,
    highSeverityCount,
  };
}
