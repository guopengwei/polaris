import type {
  AssessmentPresentation,
  CandidatePresentation,
  CandidatePresentationPage,
  PresentationAccess,
  ReviewTier,
  TrialCandidate,
  TrialCandidateAssessment,
} from "./contracts";
import type { ReviewDispositionEvent } from "./persistence.server";

export const SCREENING_ONLY_NOTICE =
  "Polaris supports screening and discussion. It does not confirm eligibility, enrollment, site availability, or complete global coverage. The responsible trial site and qualified care team must verify enrollment.";
export const LEGACY_ASSESSMENT_NOTICE =
  "Historical Legacy Assessment. It is non-comparable with current assessments and cannot be reassessed or used as current screening output.";

export function presentCandidate(
  candidate: TrialCandidate,
  registryVersions: TrialCandidateAssessment["registryVersions"] = [],
): CandidatePresentation {
  const registryVersion = registryVersions.find(
    (version) => version.id === candidate.registryVersionId,
  );
  const nctId = candidate.sourceRecordId.trim();
  const sourceUrl = /^NCT\d{8}$/i.test(nctId)
    ? `https://clinicaltrials.gov/study/${encodeURIComponent(nctId)}`
    : null;
  return {
    id: candidate.id,
    clusterId: candidate.clusterId,
    registryVersionId: candidate.registryVersionId,
    title: candidate.title,
    nctId,
    sourceUrl,
    relevanceScore:
      typeof candidate.relevanceScore === "number" &&
      Number.isFinite(candidate.relevanceScore)
        ? candidate.relevanceScore
        : null,
    registryUpdatedAt:
      registryVersion?.sourceUpdatedAt ?? registryVersion?.retrievedAt ?? null,
    sourceLabel: `${candidate.source} record ${candidate.sourceRecordId}`,
    briefSummary: registryVersion?.briefSummary ?? null,
    detailedDescription: registryVersion?.detailedDescription ?? null,
    sponsor: registryVersion?.sponsor ?? null,
    travelInformation: candidate.sites.map((site) => {
      const location = [site.city, site.region, site.country]
        .filter(Boolean)
        .join(", ");
      const distance =
        site.distanceKm == null
          ? "distance unavailable"
          : `${site.distanceKm} km`;
      return `${site.name}: ${location || "location unavailable"}; ${distance}; remote participation ${site.remoteParticipation}`;
    }),
    reviewTier: candidate.reviewTier,
    tierReasons: candidate.tierReasons,
    unknowns: candidate.criterionFindings.flatMap((finding) =>
      finding.state === "unknown" ? finding.missingEvidence : [],
    ),
    conflicts: candidate.verifiedConflicts.map(
      (conflict) => conflict.explanation,
    ),
    criterionFindings: candidate.criterionFindings,
    orderingFactors: candidate.orderingFactors,
    interventions: candidate.interventions,
    phases: candidate.phases,
    sites: candidate.sites,
    freshness: candidate.freshness,
    featured: candidate.featured,
    accountingState: candidate.accountingState,
    accountingReason: candidate.accountingReason,
    safeNextAction:
      "Prepare questions and confirm the current protocol, site status, and unknown criteria with the qualified care team.",
  };
}

export function buildPresentation(
  assessment: TrialCandidateAssessment,
  access: PresentationAccess,
): AssessmentPresentation {
  if (access.patientId !== assessment.patientId) {
    throw new Error("assessment-patient-scope-denied");
  }
  const actions = [
    "view-candidate",
    "create-discussion-packet",
    "shortlist-candidate",
  ];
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
  const candidatePage: CandidatePresentationPage = {
    items: assessment.candidates.map((candidate) =>
      presentCandidate(candidate, assessment.registryVersions),
    ),
    total: assessment.candidates.length,
    nextCursor: null,
  };
  return {
    assessmentId: assessment.id,
    patientId: assessment.patientId,
    contractVersion: assessment.contractVersion,
    lifecycle: assessment.lifecycle,
    snapshotId: assessment.snapshotId,
    snapshotCreatedAt: assessment.patientSnapshot.createdAt,
    audience: access.audience,
    safetyNotice:
      assessment.lifecycle === "legacy"
        ? `${SCREENING_ONLY_NOTICE} ${LEGACY_ASSESSMENT_NOTICE}`
        : SCREENING_ONLY_NOTICE,
    coverageSummary,
    sourceWarnings: assessment.sourceWarnings,
    portfolio: assessment.portfolio.map((candidate) =>
      presentCandidate(candidate, assessment.registryVersions),
    ),
    candidatePage,
    actions,
    reviewHistory: [],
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
    snapshotId: presentation.snapshotId,
    snapshotCreatedAt: presentation.snapshotCreatedAt,
    safetyNotice: presentation.safetyNotice,
    coverageSummary: presentation.coverageSummary,
    sourceWarnings: presentation.sourceWarnings,
    portfolio: presentation.portfolio,
    candidatePage: presentation.candidatePage,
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
  criterionStates?: TrialCandidate["criterionFindings"][number]["state"][];
  phases?: string[];
  sources?: string[];
  freshness?: string[];
  states?: TrialCandidate["accountingState"][];
  countries?: string[];
  siteIds?: string[];
  maximumDistanceKm?: number;
  interventionNames?: string[];
  modalities?: string[];
  mechanisms?: string[];
  recruitmentStatuses?: string[];
  preferenceFit?: Array<"aligned" | "partial" | "not-aligned" | "unknown">;
  lifecycles?: TrialCandidateAssessment["lifecycle"][];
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
  const preferenceValue = candidate.orderingFactors.find(
    (factor) => factor.factor === "preference-alignment",
  )?.value;
  const preferenceFit =
    preferenceValue == null
      ? "unknown"
      : preferenceValue >= 2
        ? "aligned"
        : preferenceValue === 1
          ? "partial"
          : "not-aligned";
  return (
    (!filters.tiers?.length || filters.tiers.includes(candidate.reviewTier)) &&
    (!filters.criterionStates?.length ||
      candidate.criterionFindings.some((finding) =>
        filters.criterionStates?.includes(finding.state),
      )) &&
    (!filters.phases?.length ||
      candidate.phases.some((phase) => filters.phases?.includes(phase))) &&
    (!filters.sources?.length || filters.sources.includes(candidate.source)) &&
    (!filters.freshness?.length ||
      filters.freshness.includes(candidate.freshness)) &&
    (!filters.states?.length ||
      filters.states.includes(candidate.accountingState)) &&
    (!filters.countries?.length ||
      candidate.sites.some(
        (site) => site.country && filters.countries?.includes(site.country),
      )) &&
    (!filters.siteIds?.length ||
      candidate.sites.some((site) => filters.siteIds?.includes(site.id))) &&
    (filters.maximumDistanceKm === undefined ||
      candidate.sites.some(
        (site) =>
          site.distanceKm !== undefined &&
          site.distanceKm <= (filters.maximumDistanceKm ?? 0),
      )) &&
    (!filters.interventionNames?.length ||
      candidate.interventions.some((intervention) =>
        filters.interventionNames?.includes(intervention.sourceName),
      )) &&
    (!filters.modalities?.length ||
      candidate.interventions.some((intervention) =>
        intervention.modalities.some((value) =>
          filters.modalities?.includes(value),
        ),
      )) &&
    (!filters.mechanisms?.length ||
      candidate.interventions.some((intervention) =>
        intervention.mechanisms.some((value) =>
          filters.mechanisms?.includes(value),
        ),
      )) &&
    (!filters.recruitmentStatuses?.length ||
      candidate.sites.some((site) =>
        filters.recruitmentStatuses?.includes(site.status),
      )) &&
    (!filters.preferenceFit?.length ||
      filters.preferenceFit.includes(preferenceFit))
  );
}

export function browseCandidates(
  candidates: TrialCandidate[],
  input: BrowseCandidateInput,
): CandidatePage {
  const pageSize = Math.max(1, Math.min(100, Math.floor(input.pageSize)));
  const filtered = candidates.filter((candidate) =>
    matchesFilters(candidate, input.filters),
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

export function browseCandidatePresentations(
  assessment: TrialCandidateAssessment,
  input: BrowseCandidateInput,
): CandidatePresentationPage {
  if (
    input.filters.lifecycles?.length &&
    !input.filters.lifecycles.includes(assessment.lifecycle)
  ) {
    return { items: [], total: 0, nextCursor: null };
  }
  const page = browseCandidates(assessment.candidates, input);
  return {
    items: page.items.map((candidate) =>
      presentCandidate(candidate, assessment.registryVersions),
    ),
    total: page.total,
    nextCursor: page.nextCursor,
  };
}

export function buildDiscussionPacket(
  assessment: TrialCandidateAssessment,
  patientId: string,
  dispositions: ReviewDispositionEvent[] = [],
): string {
  if (assessment.patientId !== patientId) {
    throw new Error("assessment-patient-scope-denied");
  }
  const lines = [
    "# Trial Candidate discussion packet",
    "",
    assessment.lifecycle === "legacy"
      ? `${SCREENING_ONLY_NOTICE} ${LEGACY_ASSESSMENT_NOTICE}`
      : SCREENING_ONLY_NOTICE,
    "",
    `Assessment: ${assessment.id}`,
    `Contract: ${assessment.contractVersion}`,
    `Patient Snapshot: ${assessment.snapshotId}`,
    `Patient Snapshot date: ${assessment.patientSnapshot.createdAt}`,
    `Lifecycle: ${assessment.lifecycle}`,
    "",
    "## Source coverage",
    ...assessment.coverage.map(
      (manifest) =>
        `- ${manifest.source}: ${manifest.status}; ${manifest.retainedRecords} retained; failures: ${manifest.failures.join(", ") || "none recorded"}`,
    ),
  ];
  for (const [candidateIndex, candidate] of assessment.candidates.entries()) {
    lines.push(
      "",
      `## Rank ${candidateIndex + 1}: ${candidate.title}`,
      `- Relevance Score: ${candidate.relevanceScore == null ? "Not available in this assessment format" : `${Math.max(0, Math.min(100, Math.round(candidate.relevanceScore)))}/100 (heuristic; not an eligibility probability)`}`,
      `- Review Tier: ${candidate.reviewTier}`,
      `- Source: ${candidate.source} ${candidate.sourceRecordId}`,
      `- Source link: ${/^NCT\d{8}$/i.test(candidate.sourceRecordId) ? `https://clinicaltrials.gov/study/${candidate.sourceRecordId}` : "unavailable"}`,
      `- Freshness: ${candidate.freshness}`,
      `- Why this trial may be relevant: ${candidate.tierReasons.join("; ") || "not recorded"}`,
      `- Verified Conflicts: ${candidate.verifiedConflicts.map((value) => value.explanation).join("; ") || "none recorded"}`,
      `- Unknowns: ${candidate.criterionFindings.flatMap((finding) => finding.missingEvidence).join("; ") || "none recorded"}`,
      `- Inclusion findings: ${
        candidate.criterionFindings
          .filter((finding) => finding.criterionKind === "inclusion")
          .map((finding) => `${finding.state}: ${finding.criterionText}`)
          .join("; ") || "none recorded"
      }`,
      `- Exclusion findings: ${
        candidate.criterionFindings
          .filter((finding) => finding.criterionKind === "exclusion")
          .map((finding) => `${finding.state}: ${finding.criterionText}`)
          .join("; ") || "none recorded"
      }`,
      "- Discussion questions: confirm current protocol, site recruitment, contact reachability, and every unknown criterion with the clinical team.",
    );
  }
  lines.push("", "## Clinician review history");
  if (dispositions.length === 0) {
    lines.push("- No Review Dispositions have been recorded.");
  } else {
    for (const event of dispositions) {
      lines.push(
        `- ${event.createdAt} — ${event.eventType}: ${event.disposition}; ${event.reason}; candidate: ${event.candidateId ?? "assessment"}${event.correction ? `; correction proposed for evidence ${event.correction.evidenceId} (machine finding unchanged)` : ""}`,
      );
    }
  }
  return lines.join("\n");
}
