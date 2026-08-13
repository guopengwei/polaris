import type {
  AssessmentPresentation,
  CandidatePresentation,
  PresentationAccess,
  ReviewTier,
  TrialCandidate,
  TrialCandidateAssessment,
} from "./contracts";

export const SCREENING_ONLY_NOTICE =
  "Polaris supports screening and discussion. It does not confirm eligibility, enrollment, site availability, or complete global coverage. The responsible trial site and qualified care team must verify enrollment.";

function presentCandidate(candidate: TrialCandidate): CandidatePresentation {
  return {
    id: candidate.id,
    title: candidate.title,
    sourceLabel: `${candidate.source} record ${candidate.sourceRecordId}`,
    reviewTier: candidate.reviewTier,
    tierReasons: candidate.tierReasons,
    unknowns: candidate.criterionFindings.flatMap((finding) =>
      finding.state === "unknown" ? finding.missingEvidence : [],
    ),
    conflicts: candidate.verifiedConflicts.map(
      (conflict) => conflict.explanation,
    ),
    criterionFindings: candidate.criterionFindings,
    interventions: candidate.interventions,
    phases: candidate.phases,
    sites: candidate.sites,
    freshness: candidate.freshness,
    featured: candidate.featured,
  };
}

export function buildPresentation(
  assessment: TrialCandidateAssessment,
  access: PresentationAccess,
): AssessmentPresentation {
  if (access.patientId !== assessment.patientId) {
    throw new Error("assessment-patient-scope-denied");
  }
  const actions = ["view-candidate", "create-discussion-packet"];
  if (access.canAppendDisposition && access.audience === "clinician") {
    actions.push("append-review-disposition");
  }
  if (access.canViewSensitiveEvidence) {
    actions.push("view-patient-evidence");
  }
  const coverageSummary = assessment.coverage
    .map(
      (manifest) =>
        `${manifest.source}: ${manifest.status} (${manifest.retainedRecords} retained from ${manifest.recordsSeen} records)`,
    )
    .join("; ");
  return {
    assessmentId: assessment.id,
    patientId: assessment.patientId,
    contractVersion: assessment.contractVersion,
    lifecycle: assessment.lifecycle,
    safetyNotice: SCREENING_ONLY_NOTICE,
    coverageSummary,
    sourceWarnings: assessment.sourceWarnings,
    candidates: assessment.candidates.map(presentCandidate),
    portfolioCandidateIds: assessment.portfolio.map(
      (candidate) => candidate.id,
    ),
    actions,
    ...(access.canViewSensitiveEvidence
      ? {
          sensitiveEvidence: {
            patientEvidence: assessment.patientSnapshot.evidence,
            registryVersions: assessment.registryVersions,
          },
        }
      : {}),
  };
}

function invariantValue(presentation: AssessmentPresentation): string {
  return JSON.stringify({
    assessmentId: presentation.assessmentId,
    patientId: presentation.patientId,
    contractVersion: presentation.contractVersion,
    lifecycle: presentation.lifecycle,
    safetyNotice: presentation.safetyNotice,
    coverageSummary: presentation.coverageSummary,
    sourceWarnings: presentation.sourceWarnings,
    candidates: presentation.candidates,
    portfolioCandidateIds: presentation.portfolioCandidateIds,
  });
}

export function comparePresentationInvariants(
  left: AssessmentPresentation,
  right: AssessmentPresentation,
): string[] {
  return invariantValue(left) === invariantValue(right)
    ? []
    : ["canonical-clinical-content-differs"];
}

export interface CandidateFilters {
  tiers?: ReviewTier[];
  phases?: string[];
  sources?: string[];
  freshness?: string[];
  states?: TrialCandidate["accountingState"][];
}

export interface BrowseCandidateInput {
  filters: CandidateFilters;
  pageSize: number;
  cursor: string | null;
}

export interface CandidatePage {
  items: TrialCandidate[];
  total: number;
  activeFilters: CandidateFilters;
  nextCursor: string | null;
}

function matchesFilters(
  candidate: TrialCandidate,
  filters: CandidateFilters,
): boolean {
  return (
    (!filters.tiers?.length || filters.tiers.includes(candidate.reviewTier)) &&
    (!filters.phases?.length ||
      candidate.phases.some((phase) => filters.phases?.includes(phase))) &&
    (!filters.sources?.length || filters.sources.includes(candidate.source)) &&
    (!filters.freshness?.length ||
      filters.freshness.includes(candidate.freshness)) &&
    (!filters.states?.length ||
      filters.states.includes(candidate.accountingState))
  );
}

export function browseCandidates(
  candidates: TrialCandidate[],
  input: BrowseCandidateInput,
): CandidatePage {
  const pageSize = Math.max(1, Math.min(100, Math.floor(input.pageSize)));
  const filtered = candidates
    .filter((candidate) => matchesFilters(candidate, input.filters))
    .sort(
      (left, right) =>
        left.id.localeCompare(right.id) ||
        left.registryVersionId.localeCompare(right.registryVersionId),
    );
  const start = input.cursor
    ? Math.max(
        0,
        filtered.findIndex((candidate) => candidate.id === input.cursor) + 1,
      )
    : 0;
  const items = filtered.slice(start, start + pageSize);
  const nextCursor =
    start + items.length < filtered.length ? (items.at(-1)?.id ?? null) : null;
  return {
    items,
    total: filtered.length,
    activeFilters: input.filters,
    nextCursor,
  };
}

export function buildDiscussionPacket(
  assessment: TrialCandidateAssessment,
  patientId: string,
): string {
  if (assessment.patientId !== patientId) {
    throw new Error("assessment-patient-scope-denied");
  }
  const lines = [
    "# Trial Candidate discussion packet",
    "",
    SCREENING_ONLY_NOTICE,
    "",
    `Assessment: ${assessment.id}`,
    `Contract: ${assessment.contractVersion}`,
    `Patient Snapshot: ${assessment.snapshotId}`,
    `Lifecycle: ${assessment.lifecycle}`,
    "",
    "## Source coverage",
    ...assessment.coverage.map(
      (manifest) =>
        `- ${manifest.source}: ${manifest.status}; ${manifest.retainedRecords} retained; failures: ${manifest.failures.join(", ") || "none recorded"}`,
    ),
  ];
  for (const candidate of assessment.candidates) {
    lines.push(
      "",
      `## ${candidate.title}`,
      `- Review Tier: ${candidate.reviewTier}`,
      `- Source: ${candidate.source} ${candidate.sourceRecordId}`,
      `- Freshness: ${candidate.freshness}`,
      `- Verified Conflicts: ${candidate.verifiedConflicts.map((value) => value.explanation).join("; ") || "none recorded"}`,
      `- Unknowns: ${candidate.criterionFindings.flatMap((finding) => finding.missingEvidence).join("; ") || "none recorded"}`,
      "- Discussion questions: confirm current protocol, site recruitment, contact reachability, and every unknown criterion with the clinical team.",
    );
  }
  return lines.join("\n");
}
