import type { TrialMatch } from "~/lib/services/clinical-trials.server";
import type {
  AssessmentAudience,
  AssessmentPresentation,
  AssessmentPresentationAction,
  CandidatePresentation,
  CriterionFinding,
} from "~/lib/trial-candidate-assessment/contracts";
import {
  LEGACY_ASSESSMENT_NOTICE,
  SCREENING_ONLY_NOTICE,
} from "~/lib/trial-candidate-assessment/presentation";
import { siteFreshness } from "~/lib/trial-ranking-evidence";

export function selectCandidateResultsForExperience<T>(
  candidates: T[],
  experienceEnabled: boolean,
  legacyLimit = 30,
): T[] {
  return experienceEnabled ? candidates : candidates.slice(0, legacyLimit);
}

function legacyFindings(trial: TrialMatch): CriterionFinding[] {
  const assessed = trial.criteriaAssessments.map(
    (assessment, index): CriterionFinding => ({
      criterionId: `legacy:${trial.id}:criterion:${index}`,
      criterionText: assessment.criterion,
      criterionKind: assessment.criterionKind ?? "unspecified",
      state: assessment.result === "unclear" ? "unknown" : assessment.result,
      patientEvidenceRefs: assessment.patientEvidenceRefs,
      registryEvidenceRef: `legacy:${trial.id}:registry-criterion:${index}`,
      missingEvidence: assessment.missingInformation,
      method: "model-assisted",
      methodVersion: `legacy/${trial.promptVersion}.${trial.schemaVersion}`,
    }),
  );
  const recordedGaps = new Set(
    assessed.flatMap((finding) => finding.missingEvidence),
  );
  const assessedText = new Set(
    assessed.map((finding) => finding.criterionText.trim().toLocaleLowerCase()),
  );
  const matched = trial.matchedCriteria.flatMap(
    (criterion, index): CriterionFinding[] =>
      assessedText.has(criterion.trim().toLocaleLowerCase())
        ? []
        : [
            {
              criterionId: `legacy:${trial.id}:matched:${index}`,
              criterionText: criterion,
              criterionKind: "unspecified",
              state: "met",
              patientEvidenceRefs: [],
              registryEvidenceRef: `legacy:${trial.id}:matched:${index}`,
              missingEvidence: [],
              method: "model-assisted",
              methodVersion: `legacy/${trial.promptVersion}.${trial.schemaVersion}`,
            },
          ],
  );
  const unknowns = trial.missingInformation
    .filter((gap) => !recordedGaps.has(gap))
    .map(
      (missing, index): CriterionFinding => ({
        criterionId: `legacy:${trial.id}:unknown:${index}`,
        criterionText: missing,
        criterionKind: "unspecified",
        state: "unknown",
        patientEvidenceRefs: [],
        registryEvidenceRef: `legacy:${trial.id}:unknown:${index}`,
        missingEvidence: [missing],
        method: "manual-review",
        methodVersion: `legacy/${trial.promptVersion}.${trial.schemaVersion}`,
      }),
    );
  return [...assessed, ...matched, ...unknowns];
}

function legacyCandidate(trial: TrialMatch): CandidatePresentation {
  const criterionFindings = legacyFindings(trial);
  return {
    id: trial.id,
    clusterId: `legacy:${trial.nctId}`,
    registryVersionId: `legacy:${trial.id}`,
    title: trial.title,
    nctId: trial.nctId,
    sourceUrl: /^NCT\d{8}$/i.test(trial.nctId)
      ? `https://clinicaltrials.gov/study/${encodeURIComponent(trial.nctId)}`
      : null,
    relevanceScore: Number.isFinite(trial.rankingScore)
      ? trial.rankingScore
      : null,
    registryUpdatedAt: trial.registryUpdatedAt,
    sourceLabel: `ClinicalTrials.gov historical record ${trial.nctId}`,
    briefSummary: null,
    detailedDescription: null,
    sponsor: trial.sponsor ?? null,
    travelInformation: trial.location
      ? [
          `Historical location: ${trial.location}; travel distance and remote participation were not recorded.`,
        ]
      : [],
    reviewTier: "possible-with-questions",
    tierReasons: trial.rationale?.trim()
      ? [trial.rationale.trim()]
      : ["Historical reasoning was not recorded for this Legacy Assessment."],
    unknowns: criterionFindings.flatMap((finding) =>
      finding.state === "unknown" ? finding.missingEvidence : [],
    ),
    conflicts: [],
    criterionFindings,
    orderingFactors: trial.scoreBreakdown.map((factor) => ({
      factor: factor.factor,
      direction: "higher-first",
      value: factor.score,
      missingValueTreatment: "unknown",
      explanation: `${factor.factor}: ${factor.score}`,
    })),
    interventions: [],
    phases: trial.phase ? [trial.phase] : [],
    sites: trial.sites?.length
      ? trial.sites.map((site, index) => ({
          id: `legacy-site:${trial.id}:${index}`,
          name:
            site.facility ??
            ([site.city, site.region, site.country]
              .filter(Boolean)
              .join(", ") ||
              "Unknown site"),
          city: site.city,
          country: site.country,
          status:
            siteFreshness(trial.registryUpdatedAt) === "current"
              ? site.status || "unknown"
              : "unknown",
          precision: "unknown" as const,
          remoteParticipation: "unknown" as const,
          contacts: [],
        }))
      : trial.location
        ? [
            {
              id: `legacy-site:${trial.id}`,
              name: trial.location,
              status: "unknown",
              precision: "unknown",
              remoteParticipation: "unknown",
              contacts: [],
            },
          ]
        : [],
    freshness: "superseded",
    featured: false,
    accountingState: "retained",
    accountingReason:
      "Historical Legacy Assessment retained without conversion to the current assessment method.",
    safeNextAction:
      "Request a current assessment and confirm every criterion with the qualified care team.",
  };
}

export function buildLegacyTrialResultsPresentation(input: {
  patientId: string;
  audience: AssessmentAudience;
  trials: TrialMatch[];
  canRerun: boolean;
  canExport: boolean;
  canShortlist: boolean;
}): AssessmentPresentation {
  const candidates = input.trials
    .map(legacyCandidate)
    .sort(
      (left, right) =>
        (right.relevanceScore ?? Number.NEGATIVE_INFINITY) -
        (left.relevanceScore ?? Number.NEGATIVE_INFINITY),
    );
  const snapshotCreatedAt =
    input.trials
      .map((trial) => trial.matchedAt)
      .filter((value): value is string => Boolean(value))
      .sort()
      .at(-1) ?? new Date(0).toISOString();
  const actions: AssessmentPresentationAction[] = ["view-candidate"];
  if (input.canRerun) actions.push("request-reassessment");
  if (input.canExport) actions.push("create-discussion-packet");
  if (input.canShortlist) actions.push("shortlist-candidate");
  return {
    assessmentId: `legacy-results:${input.patientId}`,
    patientId: input.patientId,
    contractVersion: "clinical-trial-results/legacy-1",
    lifecycle: "legacy",
    snapshotId: `legacy-snapshot:${input.patientId}`,
    snapshotCreatedAt,
    audience: input.audience,
    safetyNotice:
      input.trials.length > 0
        ? `${SCREENING_ONLY_NOTICE} ${LEGACY_ASSESSMENT_NOTICE}`
        : SCREENING_ONLY_NOTICE,
    coverageSummary:
      "Historical source coverage was not recorded and is not comparable with current assessments.",
    sourceWarnings: [
      "Legacy Assessment fields remain historical and are never merged with a current Trial Candidate Assessment.",
    ],
    portfolio: [],
    candidatePage: {
      items: candidates,
      total: candidates.length,
      nextCursor: null,
    },
    actions,
    reviewHistory: [],
  };
}
