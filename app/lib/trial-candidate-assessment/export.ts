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

function isSafeSummaryAssessment(
  assessment: TrialCandidateAssessment,
): boolean {
  return (
    assessment.contractVersion === "trial-candidate-assessment/4" &&
    assessment.patientSnapshot.evidence.length === 0
  );
}

function safeSummaryRows(assessment: TrialCandidateAssessment) {
  const versions = new Map(
    assessment.registryVersions.map((version) => [version.id, version]),
  );
  return assessment.candidates.map((candidate, index) => {
    const version = versions.get(candidate.registryVersionId);
    const coverage = candidate.eligibilityAssessment;
    return {
      rank: getCanonicalExportRank(candidate, index + 1),
      title: candidate.title,
      source: candidate.source,
      sourceRecordId: candidate.sourceRecordId,
      sponsor: version?.sponsor ?? null,
      studyIntent:
        version?.primaryPurpose ?? version?.briefSummary ?? "Not listed",
      interventions: candidate.interventions.map((item) => item.sourceName),
      locations: candidate.sites.map((site) =>
        [site.city, site.region, site.country].filter(Boolean).join(", "),
      ),
      assessmentCoverage: coverage?.status ?? "not-requested",
      supportedCount: coverage?.automaticSupportedCount ?? 0,
      possibleExclusionCount: coverage?.automaticPossibleExclusionCount ?? 0,
      questionsCount: coverage?.automaticUnknownCount ?? 0,
    };
  });
}

function buildSafeSummaryText(assessment: TrialCandidateAssessment): string {
  return [
    "# Trial Candidate summaries",
    "",
    SCREENING_ONLY_NOTICE,
    "Automatic findings are unconfirmed and do not change study ordering.",
    ...safeSummaryRows(assessment).flatMap((candidate) => [
      "",
      `## ${candidate.rank}. ${candidate.title}`,
      `- Study: ${candidate.source} ${candidate.sourceRecordId}`,
      `- Sponsor: ${candidate.sponsor ?? "Not listed"}`,
      `- Intervention: ${candidate.interventions.join(", ") || "Not listed"}`,
      `- Study intent: ${candidate.studyIntent}`,
      `- Locations: ${candidate.locations.join("; ") || "Not listed"}`,
      `- Assessment coverage: ${candidate.assessmentCoverage}`,
      `- Supported findings: ${candidate.supportedCount}`,
      `- Possible exclusions: ${candidate.possibleExclusionCount}`,
      `- Questions to review: ${candidate.questionsCount}`,
    ]),
  ].join("\n");
}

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
  if (
    assessment.contractVersion === "trial-candidate-assessment/5" &&
    assessment.candidates.every(
      (candidate) =>
        candidate.clinicalRelevance &&
        candidate.screeningOutlook &&
        candidate.recruitingSiteProximity,
    )
  ) {
    const rows: unknown[][] = [
      ["screening-only-notice", SCREENING_ONLY_NOTICE],
      ["assessment-id", assessment.id],
      ["contract-version", assessment.contractVersion],
      ["patient-snapshot-id", assessment.snapshotId],
      ["patient-snapshot-date", assessment.patientSnapshot.createdAt],
      ["policy-versions", JSON.stringify(assessment.policyVersions)],
      [],
      [
        "canonical-rank",
        "title",
        "source",
        "source-record-id",
        "portfolio-status",
        "clinical-relevance-strength",
        "why-it-may-fit",
        "clinical-relevance-patient-evidence",
        "clinical-relevance-registry-evidence",
        "screening-outlook",
        "screening-reasons",
        "confirmation-needs",
        "verified-conflicts",
        "nearest-site",
        "site-country",
        "distance-km-straight-line",
        "proximity-status",
        "origin-precision",
        "registry-freshness",
        "source-updated-at",
        "site-warning",
      ],
      ...assessment.candidates.map((candidate, index) => [
        candidate.canonicalRank ?? index + 1,
        candidate.title,
        candidate.source,
        candidate.sourceRecordId,
        candidate.portfolioStatus,
        candidate.clinicalRelevance?.strength,
        candidate.clinicalRelevance?.summary,
        candidate.clinicalRelevance?.patientEvidenceRefs.join("; "),
        candidate.clinicalRelevance?.registryEvidenceRefs.join("; "),
        candidate.screeningOutlook?.label,
        candidate.screeningOutlook?.reasons.join("; "),
        candidate.screeningOutlook?.confirmationNeeds.join("; "),
        candidate.verifiedConflicts
          .map((conflict) => conflict.explanation)
          .join("; "),
        candidate.recruitingSiteProximity?.siteName ?? "unavailable",
        candidate.recruitingSiteProximity?.country ?? "unavailable",
        candidate.recruitingSiteProximity?.distanceKm ?? "unavailable",
        candidate.recruitingSiteProximity?.status,
        candidate.recruitingSiteProximity?.originPrecision,
        candidate.recruitingSiteProximity?.freshness,
        candidate.recruitingSiteProximity?.sourceUpdatedAt ?? "unavailable",
        candidate.recruitingSiteProximity?.warning,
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
      candidate.relevanceScore ??
        `Review Priority: ${candidate.reviewTier}; ${candidate.tierReasons.join("; ")}`,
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
  if (isSafeSummaryAssessment(assessment)) {
    const rows = safeSummaryRows(assessment);
    if (input.format === "json") {
      return {
        filename: `trial-candidate-assessment-${identifier}.json`,
        contentType: "application/json; charset=utf-8",
        content: JSON.stringify(
          {
            notice: SCREENING_ONLY_NOTICE,
            automaticFindingsUnconfirmed: true,
            candidates: rows,
          },
          null,
          2,
        ),
        headers,
      };
    }
    if (input.format === "csv") {
      const csvRows: unknown[][] = [
        [
          "rank",
          "title",
          "source",
          "source-record-id",
          "sponsor",
          "study-intent",
          "interventions",
          "locations",
          "assessment-coverage",
          "supported-count",
          "possible-exclusion-count",
          "questions-count",
        ],
        ...rows.map((row) => [
          row.rank,
          row.title,
          row.source,
          row.sourceRecordId,
          row.sponsor,
          row.studyIntent,
          row.interventions.join("; "),
          row.locations.join("; "),
          row.assessmentCoverage,
          row.supportedCount,
          row.possibleExclusionCount,
          row.questionsCount,
        ]),
      ];
      return {
        filename: `trial-candidate-assessment-${identifier}.csv`,
        contentType: "text/csv; charset=utf-8",
        content: csvRows.map((row) => row.map(csvCell).join(",")).join("\n"),
        headers,
      };
    }
    const content = buildSafeSummaryText(assessment);
    if (input.format === "print") {
      const escaped = content
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
      return {
        filename: `trial-candidate-assessment-${identifier}.html`,
        contentType: "text/html; charset=utf-8",
        content: `<!doctype html><html><body><pre>${escaped}</pre></body></html>`,
        headers,
      };
    }
    return {
      filename:
        input.format === "email"
          ? `trial-candidate-assessment-${identifier}-email.txt`
          : `trial-candidate-assessment-${identifier}.md`,
      contentType:
        input.format === "email"
          ? "text/plain; charset=utf-8"
          : "text/markdown; charset=utf-8",
      content,
      headers,
    };
  }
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
          ...(assessment.contractVersion === "trial-candidate-assessment/5"
            ? {
                id: assessment.id,
                contractVersion: assessment.contractVersion,
                patientSnapshotId: assessment.snapshotId,
                policyVersions: assessment.policyVersions,
              }
            : {}),
          lifecycle: assessment.lifecycle,
          patientSnapshotDate: assessment.patientSnapshot.createdAt,
          coverage: assessment.coverage.map((source) => ({
            source: source.source,
            status: source.status,
            retainedRecords: source.retainedRecords,
            failures: source.failures,
          })),
          discoveryCoverage: assessment.discoveryCoverage ?? null,
          candidates: assessment.candidates.map((candidate, index) => ({
            rank: getCanonicalExportRank(candidate, index + 1),
            title: candidate.title,
            source: candidate.source,
            sourceRecordId: candidate.sourceRecordId,
            sourceLink: /^NCT\d{8}$/i.test(candidate.sourceRecordId)
              ? `https://clinicaltrials.gov/study/${candidate.sourceRecordId}`
              : null,
            ...(candidate.clinicalRelevance &&
            candidate.screeningOutlook &&
            candidate.recruitingSiteProximity
              ? {
                  canonicalRank: candidate.canonicalRank ?? index + 1,
                  portfolioStatus: candidate.portfolioStatus,
                  clinicalRelevance: candidate.clinicalRelevance,
                  screeningOutlook: candidate.screeningOutlook,
                  recruitingSiteProximity: candidate.recruitingSiteProximity,
                  rankingReasons: candidate.rankingReasons,
                }
              : {
                  relevanceScore: candidate.relevanceScore ?? null,
                  relevanceScoreDisplay:
                    candidate.relevanceScore == null
                      ? `Review Priority: ${candidate.reviewTier}; ${candidate.tierReasons.join("; ")}`
                      : `${Math.max(0, Math.min(100, Math.round(candidate.relevanceScore)))}/100 (heuristic; not an eligibility probability)`,
                  reviewTier: candidate.reviewTier,
                  tierReasons: candidate.tierReasons,
                }),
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
