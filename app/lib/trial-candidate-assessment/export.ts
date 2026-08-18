import type { TrialCandidateAssessment } from "./contracts";
import { getCanonicalExportRank } from "./export-scope";
import type { ReviewDispositionEvent } from "./persistence.server";
import {
  buildDiscussionPacket,
  LEGACY_ASSESSMENT_NOTICE,
  SCREENING_ONLY_NOTICE,
} from "./presentation";

export type AssessmentExportFormat =
  | "json"
  | "csv"
  | "markdown"
  | "print"
  | "email";

export function scopeReviewDispositions(
  dispositions: ReviewDispositionEvent[],
  candidateIds: readonly string[],
): ReviewDispositionEvent[] {
  if (candidateIds.length === 0) return dispositions;
  const requested = new Set(candidateIds);
  return dispositions.filter(
    (event) => event.candidateId == null || requested.has(event.candidateId),
  );
}

function csvCell(value: unknown): string {
  const source = String(value ?? "").replace(/\r?\n/g, " ");
  const normalized = /^[=+@-]/.test(source.trimStart()) ? `'${source}` : source;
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
    ["lifecycle", assessment.lifecycle],
    ["patient-snapshot-date", assessment.patientSnapshot.createdAt],
    ...(assessment.lifecycle === "legacy"
      ? [["legacy-warning", LEGACY_ASSESSMENT_NOTICE]]
      : []),
    [],
    [
      "rank",
      "title",
      "source",
      "source-record-id",
      "source-link",
      "relevance-score-heuristic",
      "review-tier",
      "freshness",
      "verified-conflicts",
      "unknowns",
      "criterion-findings",
      "sites-and-contact-freshness",
      "intervention-provenance",
    ],
    ...assessment.candidates.map((candidate, index) => [
      getCanonicalExportRank(candidate, index + 1),
      candidate.title,
      candidate.source,
      candidate.sourceRecordId,
      /^NCT\d{8}$/i.test(candidate.sourceRecordId)
        ? `https://clinicaltrials.gov/study/${candidate.sourceRecordId}`
        : "unavailable",
      candidate.relevanceScore ?? "Not available in this assessment format",
      candidate.reviewTier,
      candidate.freshness,
      candidate.verifiedConflicts
        .map((conflict) => conflict.explanation)
        .join("; "),
      candidate.criterionFindings
        .flatMap((finding) => finding.missingEvidence)
        .join("; ") || "none recorded",
      candidate.criterionFindings
        .map(
          (finding) =>
            `${finding.criterionKind}: ${finding.criterionText}: ${finding.state}; missing=${finding.missingEvidence.join("|") || "none"}`,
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
        .map((intervention) => intervention.sourceName)
        .join("; "),
    ]),
    [],
    ["review-event-type", "disposition", "reason", "created-at"],
    ...dispositions.map((event) => [
      event.eventType,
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
        assessment: {
          lifecycle: assessment.lifecycle,
          patientSnapshotDate: assessment.patientSnapshot.createdAt,
          coverage: assessment.coverage.map((source) => ({
            source: source.source,
            status: source.status,
            retainedRecords: source.retainedRecords,
            failures: source.failures,
          })),
          candidates: assessment.candidates.map((candidate, index) => ({
            rank: getCanonicalExportRank(candidate, index + 1),
            title: candidate.title,
            source: candidate.source,
            sourceRecordId: candidate.sourceRecordId,
            sourceLink: /^NCT\d{8}$/i.test(candidate.sourceRecordId)
              ? `https://clinicaltrials.gov/study/${candidate.sourceRecordId}`
              : null,
            relevanceScore: candidate.relevanceScore ?? null,
            relevanceScoreDisplay:
              candidate.relevanceScore == null
                ? "Not available in this assessment format"
                : `${Math.max(0, Math.min(100, Math.round(candidate.relevanceScore)))}/100 (heuristic; not an eligibility probability)`,
            reviewTier: candidate.reviewTier,
            tierReasons: candidate.tierReasons,
            freshness: candidate.freshness,
            verifiedConflicts: candidate.verifiedConflicts.map(
              (conflict) => conflict.explanation,
            ),
            criterionFindings: candidate.criterionFindings.map((finding) => ({
              criterionText: finding.criterionText,
              registryCriterionText: finding.registryCriterionText,
              plainLanguageExplanation: finding.plainLanguageExplanation,
              criterionKind: finding.criterionKind,
              state: finding.state,
              missingEvidence: finding.missingEvidence,
            })),
            interventions: candidate.interventions.map((intervention) => ({
              sourceName: intervention.sourceName,
              type: intervention.type,
              modalities: intervention.modalities,
              mechanisms: intervention.mechanisms,
              targets: intervention.targets,
              combination: intervention.combination,
            })),
            phases: candidate.phases,
            sites: candidate.sites.map((site) => ({
              name: site.name,
              status: site.status,
              country: site.country,
              region: site.region,
              city: site.city,
              precision: site.precision,
              remoteParticipation: site.remoteParticipation,
              distanceKm: site.distanceKm,
              contacts: site.contacts.map((contact) => ({
                role: contact.role,
                name: contact.name,
                email: contact.email,
                phone: contact.phone,
                retrievedAt: contact.retrievedAt,
                checkedAt: contact.checkedAt,
              })),
            })),
          })),
        },
        reviewDispositions: dispositions.map((event) => ({
          eventType: event.eventType,
          disposition: event.disposition,
          reason: event.reason,
          createdAt: event.createdAt,
          correctionProposed: Boolean(event.correction),
        })),
      },
      null,
      2,
    ),
    headers,
  };
}
