import type {
  AssessmentPresentation,
  AssessmentPresentationAction,
  CandidatePresentation,
  CandidatePresentationPage,
  PresentationAccess,
  ReviewTier,
  TrialCandidate,
  TrialCandidateAssessment,
} from "./contracts";
import { getCanonicalExportRank } from "./export-scope";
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
  const eligibility = candidate.eligibilityAssessment;
  const intervention =
    candidate.interventions.map((item) => item.sourceName).join(", ") ||
    "this study treatment";
  const questionsCount = eligibility?.automaticUnknownCount ?? 0;
  const firstSite = candidate.sites[0];
  const firstLocation = firstSite
    ? [firstSite.name, firstSite.city, firstSite.region, firstSite.country]
        .filter(Boolean)
        .join(", ")
    : null;
  const reviewQuestions = [
    `Could ${intervention} be appropriate given my diagnosis, prior treatments, and goals?`,
    questionsCount > 0
      ? `Which of the ${questionsCount} study requirements still need verification, and what records or tests would answer them?`
      : "Are there any study requirements that still need verification?",
    firstLocation
      ? `Is the study at ${firstLocation} currently recruiting, and which visits must happen in person?`
      : "Which study locations are currently recruiting, and which visits must happen in person?",
  ];
  const patientSummary: CandidatePresentation["patientSummary"] = {
    intervention,
    sponsor: registryVersion?.sponsor ?? null,
    studyIntent:
      registryVersion?.briefSummary ??
      registryVersion?.primaryPurpose ??
      "Study intent not listed",
    assessmentCoverage: eligibility?.status ?? "not-requested",
    supportedCount: eligibility?.automaticSupportedCount ?? 0,
    possibleExclusionCount: eligibility?.automaticPossibleExclusionCount ?? 0,
    questionsCount,
    reviewQuestions,
  };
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
    patientSummary,
    ...(candidate.clinicalRelevance
      ? { clinicalRelevance: candidate.clinicalRelevance }
      : {}),
    ...(candidate.screeningOutlook
      ? { screeningOutlook: candidate.screeningOutlook }
      : {}),
    ...(candidate.recruitingSiteProximity
      ? { recruitingSiteProximity: candidate.recruitingSiteProximity }
      : {}),
    ...(candidate.canonicalRank
      ? { canonicalRank: candidate.canonicalRank }
      : {}),
    ...(candidate.rankingReasons
      ? { rankingReasons: candidate.rankingReasons }
      : {}),
    ...(candidate.portfolioStatus
      ? { portfolioStatus: candidate.portfolioStatus }
      : {}),
  };
}

export function concealCandidateClinicalReview(
  candidate: CandidatePresentation,
  options: { summaryOnly?: boolean } = {},
): CandidatePresentation {
  return {
    ...candidate,
    relevanceScore: null,
    clinicalReviewWithheld: true,
    unknowns: [],
    conflicts: [],
    criterionFindings: [],
    orderingFactors: [],
    ...(options.summaryOnly
      ? {
          summaryOnly: true,
          clinicalReviewWithheld: undefined,
          reviewTier: null,
          briefSummary: null,
          detailedDescription: null,
          tierReasons: [],
          interventions: [],
          sites: candidate.sites.map((site) => ({
            ...site,
            remoteEvidence: undefined,
            contacts: [],
          })),
          accountingReason: "",
        }
      : {}),
  };
}

export function buildPresentation(
  assessment: TrialCandidateAssessment,
  access: PresentationAccess,
): AssessmentPresentation {
  if (access.patientId !== assessment.patientId) {
    throw new Error("assessment-patient-scope-denied");
  }
  const clinicalReviewVisible = access.canViewSensitiveEvidence;
  const actions: AssessmentPresentationAction[] = [
    "view-candidate",
    "create-discussion-packet",
    "shortlist-candidate",
  ];
  if (access.canAppendDisposition) {
    actions.push("append-review-disposition");
  }
  if (clinicalReviewVisible) {
    actions.push("view-patient-evidence");
  }
  const sourceCoverageSummary = assessment.coverage
    .map(
      (manifest) =>
        `${manifest.source}: ${manifest.status} (${manifest.retainedRecords} retained from ${manifest.recordsSeen} records)`,
    )
    .join("; ");
  const discoveryCoverageSummary = assessment.discoveryCoverage
    ? `Discovery: ${assessment.discoveryCoverage.discovered} discovered; ${assessment.discoveryCoverage.scopeExcluded} scope-excluded; ${assessment.discoveryCoverage.assessed} assessed; ${assessment.discoveryCoverage.deferred} deferred; ${assessment.discoveryCoverage.overrideRetained} override-retained`
    : "";
  const coverageSummary = [sourceCoverageSummary, discoveryCoverageSummary]
    .filter(Boolean)
    .join("; ");
  const candidatePage: CandidatePresentationPage = {
    items: assessment.candidates.map((candidate) => {
      const presented = presentCandidate(
        candidate,
        assessment.registryVersions,
      );
      return clinicalReviewVisible
        ? presented
        : concealCandidateClinicalReview(presented, {
            summaryOnly:
              assessment.contractVersion === "trial-candidate-assessment/4",
          });
    }),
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
    discoveryCoverage: assessment.discoveryCoverage ?? null,
    ...(access.canViewDiscoveryAudit && assessment.discoveryDecisions
      ? { discoveryAudit: assessment.discoveryDecisions }
      : {}),
    portfolio: assessment.portfolio.map((candidate) => {
      const presented = presentCandidate(
        candidate,
        assessment.registryVersions,
      );
      return clinicalReviewVisible
        ? presented
        : concealCandidateClinicalReview(presented, {
            summaryOnly:
              assessment.contractVersion === "trial-candidate-assessment/4",
          });
    }),
    candidatePage,
    actions,
    reviewHistory: [],
    ...(clinicalReviewVisible
      ? {
          sensitiveEvidence: {
            patientEvidence: assessment.patientSnapshot.evidence,
            registryVersions: assessment.registryVersions,
            ...(assessment.patientSnapshot.metadata?.manifestDigest
              ? {
                  patientManifestDigest:
                    assessment.patientSnapshot.metadata.manifestDigest,
                }
              : {}),
          },
        }
      : {}),
  };
}

function invariantValue(presentation: AssessmentPresentation): string {
  const sharedCandidate = (candidate: CandidatePresentation) => ({
    id: candidate.id,
    clusterId: candidate.clusterId,
    registryVersionId: candidate.registryVersionId,
    title: candidate.title,
    nctId: candidate.nctId,
    sourceUrl: candidate.sourceUrl,
    registryUpdatedAt: candidate.registryUpdatedAt,
    sourceLabel: candidate.sourceLabel,
    briefSummary: candidate.briefSummary,
    sponsor: candidate.sponsor,
    travelInformation: candidate.travelInformation,
    phases: candidate.phases,
    freshness: candidate.freshness,
    featured: candidate.featured,
    safeNextAction: candidate.safeNextAction,
    patientSummary: candidate.patientSummary,
    clinicalRelevance: candidate.clinicalRelevance,
    screeningOutlook: candidate.screeningOutlook,
    recruitingSiteProximity: candidate.recruitingSiteProximity,
    canonicalRank: candidate.canonicalRank,
    rankingReasons: candidate.rankingReasons,
    portfolioStatus: candidate.portfolioStatus,
  });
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
    discoveryCoverage: presentation.discoveryCoverage,
    portfolio: presentation.portfolio.map(sharedCandidate),
    candidatePage: {
      ...presentation.candidatePage,
      items: presentation.candidatePage.items.map(sharedCandidate),
    },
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
  query?: string;
  tiers?: ReviewTier[];
  screeningOutlooks?: NonNullable<
    TrialCandidate["screeningOutlook"]
  >["state"][];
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
    (!filters.query?.trim() ||
      candidate.title
        .toLocaleLowerCase("en-US")
        .includes(filters.query.trim().toLocaleLowerCase("en-US")) ||
      candidate.sourceRecordId
        .toLocaleLowerCase("en-US")
        .includes(filters.query.trim().toLocaleLowerCase("en-US"))) &&
    (!filters.tiers?.length || filters.tiers.includes(candidate.reviewTier)) &&
    (!filters.screeningOutlooks?.length ||
      Boolean(
        candidate.screeningOutlook &&
          filters.screeningOutlooks.includes(candidate.screeningOutlook.state),
      )) &&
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
  const cursorIndex = input.cursor
    ? filtered.findIndex((candidate) => candidate.id === input.cursor)
    : -1;
  if (input.cursor && cursorIndex < 0) {
    throw new Error("invalid-candidate-cursor");
  }
  const start = input.cursor ? cursorIndex + 1 : 0;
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
    `Patient Snapshot date: ${assessment.patientSnapshot.createdAt}`,
    `Lifecycle: ${assessment.lifecycle}`,
    "",
    "## Source coverage",
    ...assessment.coverage.map(
      (manifest) =>
        `- ${manifest.source}: ${manifest.status}; ${manifest.retainedRecords} retained; failures: ${manifest.failures.join(", ") || "none recorded"}`,
    ),
    ...(assessment.discoveryCoverage
      ? [
          `- Discovery cutoff accounting: ${assessment.discoveryCoverage.discovered} discovered; ${assessment.discoveryCoverage.scopeExcluded} scope-excluded; ${assessment.discoveryCoverage.assessed} assessed; ${assessment.discoveryCoverage.deferred} deferred; ${assessment.discoveryCoverage.overrideRetained} override-retained`,
        ]
      : []),
  ];
  for (const [candidateIndex, candidate] of assessment.candidates.entries()) {
    if (candidate.clinicalRelevance && candidate.screeningOutlook) {
      const proximity = candidate.recruitingSiteProximity;
      lines.push(
        "",
        `## Rank ${candidate.canonicalRank ?? candidateIndex + 1}: ${candidate.title}`,
        `- Why it may fit: ${candidate.clinicalRelevance.summary}`,
        `- Screening outlook: ${candidate.screeningOutlook.label}`,
        `- Screening reasons: ${candidate.screeningOutlook.reasons.join("; ") || "None recorded"}`,
        `- Confirmation needed: ${candidate.screeningOutlook.confirmationNeeds.join("; ") || "None recorded"}`,
        proximity?.status === "definitive"
          ? `- Registry-listed recruiting site: ${proximity.siteName ?? proximity.siteId}; ${proximity.distanceKm} km straight-line distance; ${proximity.freshness}; source updated ${proximity.sourceUpdatedAt ?? "unavailable"}`
          : `- Registry-listed recruiting site: proximity unavailable; ${proximity?.limitation ?? "No reliable site evidence"}`,
        `- Site warning: ${proximity?.warning ?? "Registry status does not confirm an open enrollment slot."}`,
        `- Portfolio: ${candidate.portfolioStatus ?? "not recorded"}`,
        `- Source: ${candidate.source} ${candidate.sourceRecordId}`,
      );
    } else {
      lines.push(
        "",
        `## Rank ${getCanonicalExportRank(candidate, candidateIndex + 1)}: ${candidate.title}`,
        candidate.relevanceScore == null
          ? `- Review Priority: ${candidate.reviewTier}; ${candidate.tierReasons.join("; ") || "explanation not recorded"}`
          : `- Relevance Score: ${Math.max(0, Math.min(100, Math.round(candidate.relevanceScore)))}/100 (heuristic; not an eligibility probability)`,
        `- Review Tier: ${candidate.reviewTier}`,
        `- Source: ${candidate.source} ${candidate.sourceRecordId}`,
        `- Source link: ${/^NCT\d{8}$/i.test(candidate.sourceRecordId) ? `https://clinicaltrials.gov/study/${candidate.sourceRecordId}` : "unavailable"}`,
        `- Freshness: ${candidate.freshness}`,
        `- Why this trial may be relevant: ${candidate.tierReasons.join("; ") || "not recorded"}`,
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
    // Preserve authorized evidence and operational details in every contract version.
    lines.push(
      `- Verified Conflicts: ${candidate.verifiedConflicts.map((value) => value.explanation).join("; ") || "none recorded"}`,
      `- Criterion evidence (exact source-language text): ${candidate.criterionFindings.map((finding) => `${finding.criterionKind}; ${finding.state}: ${finding.registryCriterionText ?? finding.criterionText}; ${finding.plainLanguageExplanation ?? ""}; missing evidence: ${finding.missingEvidence.join("; ") || "none recorded"}`).join("\n  ") || "none recorded"}`,
      `- Interventions: ${candidate.interventions.map((intervention) => `${intervention.sourceName} (${intervention.type})`).join("; ") || "none recorded"}`,
      `- Sites and contacts: ${candidate.sites.map((site) => `${site.name}; ${site.status}; ${[site.city, site.region, site.country].filter(Boolean).join(", ")}; distance: ${site.distanceKm ?? "unavailable"} km; ${site.contacts.map((contact) => `${contact.role ?? "contact"}: ${contact.name ?? ""}; ${contact.email ?? ""}; ${contact.phone ?? ""}; retrieved ${contact.retrievedAt}; checked ${contact.checkedAt ?? "not independently checked"}`).join("; ")}`).join("\n  ") || "none recorded"}`,
      ...(/^NCT\d{8}$/i.test(candidate.sourceRecordId)
        ? [
            `- Source protocol: [${candidate.sourceRecordId}](https://clinicaltrials.gov/study/${candidate.sourceRecordId})`,
          ]
        : []),
    );
  }
  lines.push("", "## Clinician review history");
  if (dispositions.length === 0) {
    lines.push("- No Review Dispositions have been recorded.");
  } else {
    for (const event of dispositions) {
      lines.push(
        `- ${event.createdAt} — ${event.eventType}: ${event.disposition}; ${event.reason}${event.correction ? "; correction proposed (machine finding unchanged)" : ""}`,
      );
    }
  }
  return lines.join("\n");
}
