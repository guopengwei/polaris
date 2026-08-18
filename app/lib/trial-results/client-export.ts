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
  const rows: unknown[][] = [
    ["screening-only-notice", presentation.safetyNotice],
    ["patient-snapshot-id", presentation.snapshotId],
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
      candidate.relevanceScore ?? "Not available in this assessment format",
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
  const legacyWarning =
    presentation.lifecycle === "legacy"
      ? `\n${presentation.sourceWarnings.join(" ")}\n`
      : "";
  return [
    "Clinical Trial Candidates",
    presentation.safetyNotice,
    legacyWarning,
    `Patient Snapshot: ${presentation.snapshotId} (${presentation.snapshotCreatedAt.slice(0, 10)})`,
    ...candidates.flatMap((candidate) => {
      const rank =
        presentation.candidatePage.items.findIndex(
          (item) => item.id === candidate.id,
        ) + 1;
      const score =
        candidate.relevanceScore === null
          ? "Not available in this assessment format"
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
        `Relevance Score: ${score}`,
        `Why it may be relevant: ${candidate.tierReasons.join("; ") || "Not recorded"}`,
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
