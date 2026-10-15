import type { AnalysisReportManifestV2 } from "./manifest";

export type AnalysisReportDistributionLabels = {
  bottomLine: string;
  keyFindings: string;
  priority: string;
  certainty: string;
  evidence: string;
  gaps: string;
  discussionItems: string;
  limitations: string;
  provenance: string;
  generated: string;
  engine: string;
  promptVersion: string;
  schemaVersion: string;
  inputSnapshot: string;
  clinicalView: string;
  clinicianReviewWarning?: string;
  interpretation?: Record<string, string>;
};

export const ANALYSIS_REPORT_CLINICIAN_REVIEW_WARNING =
  "UNVERIFIED AI DRAFT — CLINICIAN REVIEW REQUIRED.";

const REDUNDANT_SOURCE_TITLES = new Set([
  "Governed patient snapshot",
  "Authorized guideline package",
]);

export function isPresentableAnalysisReportSource(
  source: AnalysisReportManifestV2["sources"][number],
): boolean {
  return !REDUNDANT_SOURCE_TITLES.has(source.title);
}

function safeLine(value: string): string {
  return value.replace(/[\r\n]+/gu, " ").trim();
}

export function buildAnalysisReportMarkdown(input: {
  manifest: AnalysisReportManifestV2;
  labels: AnalysisReportDistributionLabels;
  clinicalDetail?: string | null;
}): string {
  const { manifest, labels } = input;
  const sourceById = new Map(
    manifest.sources.map((source) => [source.id, source]),
  );
  const renderEvidenceRefs = (references: string[]) =>
    references
      .map((reference) => {
        const source = sourceById.get(reference);
        return source?.url ? `[${reference}](${source.url})` : reference;
      })
      .join(", ");
  const lines = [
    `> **${labels.clinicianReviewWarning ?? ANALYSIS_REPORT_CLINICIAN_REVIEW_WARNING}**`,
    "",
    `**${labels.generated}:** ${manifest.generatedAt}`,
    "",
    `## ${labels.bottomLine}`,
    "",
    manifest.bottomLine,
    "",
    `## ${labels.keyFindings}`,
    "",
    ...manifest.keyFindings.map(
      (finding) =>
        `- **${labels.priority}: ${labels.interpretation?.[finding.priority] ?? finding.priority}; ${labels.certainty}: ${labels.interpretation?.[finding.certainty] ?? finding.certainty}.** ${finding.statement} ${renderEvidenceRefs(finding.evidenceRefs)}`,
    ),
    "",
    `## ${labels.gaps}`,
    "",
    ...(manifest.dataGaps.length > 0
      ? manifest.dataGaps.map(
          (gap) =>
            `- **${safeLine(gap.title)}:** ${gap.details}${gap.evidenceRefs.length > 0 ? ` ${renderEvidenceRefs(gap.evidenceRefs)}` : ""}`,
        )
      : ["- —"]),
    "",
    `## ${labels.discussionItems}`,
    "",
    ...manifest.discussionItems.map(
      (item) =>
        `- ${item.question}${item.evidenceRefs.length > 0 ? ` ${renderEvidenceRefs(item.evidenceRefs)}` : ""}`,
    ),
  ];

  const clinicalDetail = input.clinicalDetail?.trim();
  if (clinicalDetail) {
    lines.push("", `## ${labels.clinicalView}`, "", clinicalDetail);
  }

  lines.push(
    "",
    `## ${labels.evidence}`,
    "",
    ...manifest.sources
      .filter(isPresentableAnalysisReportSource)
      .map(
        (source) =>
          `- **${source.id}: ${safeLine(source.title)}.** ${source.type}; ${source.freshness}${source.date ? `; ${source.date}` : ""}${source.url ? `; [${safeLine(source.title)}](${source.url})` : ""}`,
      ),
    "",
    `## ${labels.limitations}`,
    "",
    ...manifest.limitations.map((limitation) => `- ${limitation}`),
    "",
    `## ${labels.provenance}`,
    "",
    `- **${labels.engine}:** ${manifest.engine}`,
    `- **${labels.promptVersion}:** ${manifest.promptVersion}`,
    `- **${labels.schemaVersion}:** ${manifest.schemaVersion}`,
    `- **${labels.inputSnapshot}:** ${manifest.inputSnapshot.contentHash}`,
  );

  return lines.join("\n").trim();
}
