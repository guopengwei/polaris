import type { TrialCandidateAssessment } from "./contracts";
import type { ReviewDispositionEvent } from "./persistence.server";
import { buildDiscussionPacket, SCREENING_ONLY_NOTICE } from "./presentation";

export type AssessmentExportFormat =
  | "json"
  | "csv"
  | "markdown"
  | "print"
  | "email";

function csvCell(value: unknown): string {
  const normalized = String(value ?? "").replace(/\r?\n/g, " ");
  return `"${normalized.replace(/"/g, '""')}"`;
}

function safeIdentifier(value: string): string {
  const safe = value.replace(/[^a-zA-Z0-9_-]/g, "-").replace(/-+/g, "-");
  return safe.slice(0, 80) || "assessment";
}

function buildCsv(
  assessment: TrialCandidateAssessment,
  dispositions: ReviewDispositionEvent[],
): string {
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
      "criterion-findings-and-evidence",
      "sites-and-contact-freshness",
      "intervention-provenance",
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
      candidate.criterionFindings
        .map(
          (finding) =>
            `${finding.criterionText}: ${finding.state}; registry=${finding.registryEvidenceRef}; patient=${finding.patientEvidenceRefs.join("|") || "none"}`,
        )
        .join("; "),
      candidate.sites
        .map(
          (site) =>
            `${site.name} (${site.status}); ${site.contacts
              .map(
                (contact) =>
                  `${contact.role ?? "contact"}:${contact.email ?? contact.phone ?? "no-channel"}@${contact.retrievedAt}`,
              )
              .join("|")}`,
        )
        .join("; "),
      candidate.interventions
        .map(
          (intervention) =>
            `${intervention.sourceName}: ${intervention.provenance}`,
        )
        .join("; "),
    ]),
    [],
    [
      "review-event-type",
      "candidate-id",
      "disposition",
      "reason",
      "created-at",
    ],
    ...dispositions.map((event) => [
      event.eventType,
      event.candidateId ?? "assessment",
      event.disposition,
      event.reason,
      event.createdAt,
    ]),
  ];
  return rows.map((row) => row.map(csvCell).join(",")).join("\n");
}

export function buildAssessmentExport(
  assessment: TrialCandidateAssessment,
  input: {
    patientId: string;
    format: AssessmentExportFormat;
    dispositions?: ReviewDispositionEvent[];
  },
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
  const dispositions = input.dispositions ?? [];
  const headers = {
    "Cache-Control": "private, no-store",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "X-Content-Type-Options": "nosniff",
  };
  if (input.format === "csv") {
    return {
      filename: `trial-candidate-assessment-${identifier}.csv`,
      contentType: "text/csv; charset=utf-8",
      content: buildCsv(assessment, dispositions),
      headers,
    };
  }
  if (input.format === "markdown") {
    return {
      filename: `trial-candidate-assessment-${identifier}.md`,
      contentType: "text/markdown; charset=utf-8",
      content: buildDiscussionPacket(assessment, input.patientId, dispositions),
      headers,
    };
  }
  if (input.format === "print") {
    const markdown = buildDiscussionPacket(
      assessment,
      input.patientId,
      dispositions,
    );
    const escaped = markdown
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return {
      filename: `trial-candidate-assessment-${identifier}.html`,
      contentType: "text/html; charset=utf-8",
      content: `<!doctype html><html><head><meta charset="utf-8"><title>Trial Candidate Assessment</title><style>body{font:16px/1.5 system-ui;max-width:900px;margin:auto;padding:2rem}pre{white-space:pre-wrap}@media print{body{max-width:none}}</style></head><body><pre>${escaped}</pre></body></html>`,
      headers,
    };
  }
  if (input.format === "email") {
    return {
      filename: `trial-candidate-assessment-${identifier}-email.txt`,
      contentType: "text/plain; charset=utf-8",
      content: buildDiscussionPacket(assessment, input.patientId, dispositions),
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
        reviewDispositions: dispositions,
      },
      null,
      2,
    ),
    headers,
  };
}
