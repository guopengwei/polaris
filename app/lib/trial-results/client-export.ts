import type {
  AssessmentPresentation,
  CandidatePresentation,
} from "~/lib/trial-candidate-assessment/contracts";

function protectSpreadsheetCell(value: unknown): string {
  const source = String(value ?? "").replace(/\r?\n/g, " ");
  return /^[=+@-]/.test(source.trimStart()) ? `'${source}` : source;
}

function csvCell(value: unknown): string {
  return `"${protectSpreadsheetCell(value).replace(/"/g, '""')}"`;
}

function selectedCandidates(
  presentation: AssessmentPresentation,
  candidateIds?: ReadonlySet<string>,
): CandidatePresentation[] {
  if (!candidateIds || candidateIds.size === 0) {
    return presentation.candidatePage.items;
  }
  return presentation.candidatePage.items.filter((candidate) =>
    candidateIds.has(candidate.id),
  );
}

export function buildPresentationCsv(
  presentation: AssessmentPresentation,
  candidateIds?: ReadonlySet<string>,
): string {
  const selected = selectedCandidates(presentation, candidateIds);
  if (
    presentation.contractVersion === "trial-candidate-assessment/5" &&
    selected.every(
      (candidate) =>
        candidate.clinicalRelevance &&
        candidate.screeningOutlook &&
        candidate.recruitingSiteProximity,
    )
  ) {
    const rows: unknown[][] = [
      ["screening-only-notice", presentation.safetyNotice],
      ["assessment-id", presentation.assessmentId],
      ["patient-snapshot-id", presentation.snapshotId],
      ["patient-snapshot-date", presentation.snapshotCreatedAt],
      [],
      [
        "canonical-rank",
        "title",
        "registry-identifier",
        "portfolio-status",
        "why-it-may-fit",
        "screening-outlook",
        "confirmation-needs",
        "nearest-registry-listed-recruiting-site",
        "straight-line-distance-km",
        "proximity-status",
        "location-precision",
        "registry-freshness",
        "registry-source-updated-at",
        "site-warning",
      ],
      ...selected.map((candidate) => [
        candidate.canonicalRank,
        candidate.title,
        candidate.nctId,
        candidate.portfolioStatus,
        candidate.clinicalRelevance?.summary,
        candidate.screeningOutlook?.label,
        candidate.screeningOutlook?.confirmationNeeds.join("; "),
        candidate.recruitingSiteProximity?.siteName ?? "unavailable",
        candidate.recruitingSiteProximity?.distanceKm ?? "unavailable",
        candidate.recruitingSiteProximity?.status,
        candidate.recruitingSiteProximity?.originPrecision,
        candidate.recruitingSiteProximity?.freshness,
        candidate.recruitingSiteProximity?.sourceUpdatedAt ?? "unavailable",
        candidate.recruitingSiteProximity?.warning,
      ]),
    ];
    return rows.map((row) => row.map(csvCell).join(",")).join("\n");
  }
  if (selected.some((candidate) => candidate.summaryOnly)) {
    const safeRows: unknown[][] = [
      [
        "rank",
        "title",
        "nct-id",
        "intervention",
        "sponsor",
        "study-intent",
        "assessment-coverage",
        "supported-count",
        "possible-exclusion-count",
        "questions-count",
      ],
      ...selected.map((candidate) => [
        presentation.candidatePage.items.findIndex(
          (item) => item.id === candidate.id,
        ) + 1,
        candidate.title,
        candidate.nctId,
        candidate.patientSummary?.intervention,
        candidate.patientSummary?.sponsor,
        candidate.patientSummary?.studyIntent,
        candidate.patientSummary?.assessmentCoverage,
        candidate.patientSummary?.supportedCount,
        candidate.patientSummary?.possibleExclusionCount,
        candidate.patientSummary?.questionsCount,
      ]),
    ];
    return safeRows.map((row) => row.map(csvCell).join(",")).join("\n");
  }
  const rows: unknown[][] = [
    ["screening-only-notice", presentation.safetyNotice],
    ["patient-snapshot-date", presentation.snapshotCreatedAt],
    ...(presentation.lifecycle === "legacy"
      ? [["legacy-warning", presentation.sourceWarnings.join(" ")]]
      : []),
    [],
    [
      "rank",
      "title",
      "nct-id",
      "source-link",
      "relevance-score-heuristic",
      "patient-specific-reasoning",
      "verified-conflicts",
      "unknowns",
      "inclusion-findings",
      "exclusion-findings",
      "registry-freshness",
      "registry-updated-at",
    ],
    ...selectedCandidates(presentation, candidateIds).map((candidate) => [
      presentation.candidatePage.items.findIndex(
        (item) => item.id === candidate.id,
      ) + 1,
      candidate.title,
      candidate.nctId,
      candidate.sourceUrl ?? "unavailable",
      candidate.relevanceScore ??
        `Review Priority: ${candidate.reviewTier}; ${candidate.tierReasons.join("; ")}`,
      candidate.tierReasons.join("; "),
      candidate.conflicts.join("; ") || "none recorded",
      candidate.unknowns.join("; ") || "none recorded",
      candidate.criterionFindings
        .filter((finding) => finding.criterionKind === "inclusion")
        .map(
          (finding) =>
            `${finding.criterionText}: ${finding.state}; missing=${finding.missingEvidence.join("|") || "none"}`,
        )
        .join("; "),
      candidate.criterionFindings
        .filter((finding) => finding.criterionKind === "exclusion")
        .map(
          (finding) =>
            `${finding.criterionText}: ${finding.state}; missing=${finding.missingEvidence.join("|") || "none"}`,
        )
        .join("; "),
      candidate.freshness,
      candidate.registryUpdatedAt ?? "unavailable",
    ]),
  ];
  return rows.map((row) => row.map(csvCell).join(",")).join("\n");
}

export function buildPresentationShareText(
  presentation: AssessmentPresentation,
  candidateIds?: ReadonlySet<string>,
): string {
  const candidates = selectedCandidates(presentation, candidateIds);
  if (
    presentation.contractVersion === "trial-candidate-assessment/5" &&
    candidates.every(
      (candidate) =>
        candidate.clinicalRelevance &&
        candidate.screeningOutlook &&
        candidate.recruitingSiteProximity,
    )
  ) {
    return [
      "Clinical Trial Candidate discussion shortlist",
      presentation.safetyNotice,
      `Assessment: ${presentation.assessmentId}`,
      `Patient Snapshot: ${presentation.snapshotId} (${presentation.snapshotCreatedAt.slice(0, 10)})`,
      ...candidates.flatMap((candidate) => [
        "",
        `${candidate.canonicalRank}. ${candidate.title}`,
        `Source: ${candidate.nctId}${candidate.sourceUrl ? ` — ${candidate.sourceUrl}` : ""}`,
        `Why it may fit: ${candidate.clinicalRelevance?.summary}`,
        `Screening outlook: ${candidate.screeningOutlook?.label}`,
        `Confirmation needed: ${candidate.screeningOutlook?.confirmationNeeds.join("; ") || "None recorded"}`,
        candidate.recruitingSiteProximity?.status === "definitive"
          ? `Registry-listed recruiting site: ${candidate.recruitingSiteProximity.siteName}; ${candidate.recruitingSiteProximity.distanceKm} km straight-line distance`
          : `Registry-listed recruiting site: proximity unavailable; ${candidate.recruitingSiteProximity?.limitation}`,
        candidate.recruitingSiteProximity?.warning ?? "",
      ]),
    ].join("\n");
  }
  if (candidates.some((candidate) => candidate.summaryOnly)) {
    return [
      "Clinical Trial Candidate Summaries",
      presentation.safetyNotice,
      "Automatic findings are unconfirmed and do not change study ordering.",
      ...candidates.flatMap((candidate, index) => [
        "",
        `${index + 1}. ${candidate.title}`,
        `Source: ${candidate.nctId}${candidate.sourceUrl ? ` — ${candidate.sourceUrl}` : ""}`,
        `Intervention: ${candidate.patientSummary?.intervention ?? "Not listed"}`,
        `Sponsor: ${candidate.patientSummary?.sponsor ?? "Not listed"}`,
        `Study intent: ${candidate.patientSummary?.studyIntent ?? "Not listed"}`,
        `Assessment coverage: ${candidate.patientSummary?.assessmentCoverage ?? "not-requested"}`,
        `Supported findings: ${candidate.patientSummary?.supportedCount ?? 0}`,
        `Possible exclusions: ${candidate.patientSummary?.possibleExclusionCount ?? 0}`,
        `Questions to review: ${candidate.patientSummary?.questionsCount ?? 0}`,
      ]),
    ].join("\n");
  }
  const legacyWarning =
    presentation.lifecycle === "legacy"
      ? `\n${presentation.sourceWarnings.join(" ")}\n`
      : "";
  return [
    "Clinical Trial Candidates",
    presentation.safetyNotice,
    legacyWarning,
    `Patient Snapshot date: ${presentation.snapshotCreatedAt.slice(0, 10)}`,
    ...candidates.flatMap((candidate) => {
      const rank =
        presentation.candidatePage.items.findIndex(
          (item) => item.id === candidate.id,
        ) + 1;
      const score =
        candidate.relevanceScore === null
          ? `${candidate.reviewTier}; ${candidate.tierReasons.join("; ")}`
          : `${Math.round(candidate.relevanceScore)}/100 (heuristic Relevance Score, not an eligibility probability)`;
      const inclusion = candidate.criterionFindings
        .filter((finding) => finding.criterionKind === "inclusion")
        .map((finding) => `${finding.state}: ${finding.criterionText}`)
        .join("; ");
      const exclusion = candidate.criterionFindings
        .filter((finding) => finding.criterionKind === "exclusion")
        .map((finding) => `${finding.state}: ${finding.criterionText}`)
        .join("; ");
      return [
        "",
        `${rank}. ${candidate.title}`,
        `Source: ${candidate.nctId}${candidate.sourceUrl ? ` — ${candidate.sourceUrl}` : ""}`,
        candidate.relevanceScore === null
          ? `Review Priority: ${score}`
          : `Relevance Score: ${score}`,
        `Why clinician review is warranted: ${candidate.tierReasons.join("; ") || "Not recorded"}`,
        `Verified Conflicts: ${candidate.conflicts.join("; ") || "None recorded; eligibility remains unconfirmed"}`,
        `Unknowns: ${candidate.unknowns.join("; ") || "None recorded; eligibility remains unconfirmed"}`,
        `Inclusion findings: ${inclusion || "Not recorded"}`,
        `Exclusion findings: ${exclusion || "Not recorded"}`,
        `Registry freshness: ${candidate.freshness}${candidate.registryUpdatedAt ? ` (${candidate.registryUpdatedAt.slice(0, 10)})` : ""}`,
      ];
    }),
  ]
    .filter(Boolean)
    .join("\n");
}
