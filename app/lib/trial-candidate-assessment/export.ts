import type { TrialCandidateAssessment } from "./contracts";
import { buildDiscussionPacket, SCREENING_ONLY_NOTICE } from "./presentation";

export type AssessmentExportFormat = "json" | "csv" | "markdown";

function csvCell(value: unknown): string {
  const normalized = String(value ?? "").replace(/\r?\n/g, " ");
  return `"${normalized.replace(/"/g, '""')}"`;
}

function safeIdentifier(value: string): string {
  const safe = value.replace(/[^a-zA-Z0-9_-]/g, "-").replace(/-+/g, "-");
  return safe.slice(0, 80) || "assessment";
}

function buildCsv(assessment: TrialCandidateAssessment): string {
  const rows = [
    ["screening-only-notice", SCREENING_ONLY_NOTICE],
    ["assessment-id", assessment.id],
    ["contract-version", assessment.contractVersion],
    ["lifecycle", assessment.lifecycle],
    [],
    [
      "candidate-id",
      "source",
      "source-record-id",
      "review-tier",
      "freshness",
      "verified-conflicts",
      "unknowns",
      "registry-version-id",
    ],
    ...assessment.candidates.map((candidate) => [
      candidate.id,
      candidate.source,
      candidate.sourceRecordId,
      candidate.reviewTier,
      candidate.freshness,
      candidate.verifiedConflicts
        .map((conflict) => conflict.explanation)
        .join("; "),
      candidate.criterionFindings
        .flatMap((finding) => finding.missingEvidence)
        .join("; ") || "none recorded",
      candidate.registryVersionId,
    ]),
  ];
  return rows.map((row) => row.map(csvCell).join(",")).join("\n");
}

export function buildAssessmentExport(
  assessment: TrialCandidateAssessment,
  input: { patientId: string; format: AssessmentExportFormat },
): {
  filename: string;
  contentType: string;
  content: string;
  headers: Record<string, string>;
} {
  if (assessment.patientId !== input.patientId) {
    throw new Error("assessment-patient-scope-denied");
  }
  const identifier = safeIdentifier(assessment.id);
  const headers = {
    "Cache-Control": "private, no-store",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "X-Content-Type-Options": "nosniff",
  };
  if (input.format === "csv") {
    return {
      filename: `trial-candidate-assessment-${identifier}.csv`,
      contentType: "text/csv; charset=utf-8",
      content: buildCsv(assessment),
      headers,
    };
  }
  if (input.format === "markdown") {
    return {
      filename: `trial-candidate-assessment-${identifier}.md`,
      contentType: "text/markdown; charset=utf-8",
      content: buildDiscussionPacket(assessment, input.patientId),
      headers,
    };
  }
  return {
    filename: `trial-candidate-assessment-${identifier}.json`,
    contentType: "application/json; charset=utf-8",
    content: JSON.stringify(
      {
        notice: SCREENING_ONLY_NOTICE,
        assessment,
      },
      null,
      2,
    ),
    headers,
  };
}
