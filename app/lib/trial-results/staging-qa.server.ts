import type {
  AssessmentAudience,
  AssessmentLifecycle,
  AssessmentPresentation,
  CandidatePresentation,
} from "~/lib/trial-candidate-assessment/contracts";
import {
  LEGACY_ASSESSMENT_NOTICE,
  SCREENING_ONLY_NOTICE,
} from "~/lib/trial-candidate-assessment/presentation";
import type { TrialResultsExecutionState } from "./execution";

export const TRIAL_RESULTS_QA_PATIENT_ID = "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ";
export const TRIAL_RESULTS_QA_CAREGIVER_ID = "caregiver_123456789";
export const TRIAL_RESULTS_QA_PROXY_PATIENT_ID = "qa_proxy_patient_staging";

const QA_SCENARIO_PARAM = "trialResultsQaScenario";

const QA_SCENARIOS = [
  "empty",
  "completed",
  "rerunning",
  "retrying",
  "failed",
  "stale-snapshot",
  "score-unavailable",
  "legacy",
] as const;

export type TrialResultsQaScenario = (typeof QA_SCENARIOS)[number];

type ScenarioConfig = {
  lifecycle: AssessmentLifecycle;
  executionState: TrialResultsExecutionState;
  attempt: number | null;
  priorSnapshot: boolean;
  hasCandidates: boolean;
  stale: boolean;
  scoreUnavailable: boolean;
};

const SCENARIO_CONFIG = {
  empty: {
    lifecycle: "current",
    executionState: "complete",
    attempt: null,
    priorSnapshot: false,
    hasCandidates: false,
    stale: false,
    scoreUnavailable: false,
  },
  completed: {
    lifecycle: "current",
    executionState: "complete",
    attempt: null,
    priorSnapshot: false,
    hasCandidates: true,
    stale: false,
    scoreUnavailable: false,
  },
  rerunning: {
    lifecycle: "reassessing",
    executionState: "running",
    attempt: null,
    priorSnapshot: true,
    hasCandidates: true,
    stale: false,
    scoreUnavailable: false,
  },
  retrying: {
    lifecycle: "reassessing",
    executionState: "retrying",
    attempt: 2,
    priorSnapshot: true,
    hasCandidates: true,
    stale: false,
    scoreUnavailable: false,
  },
  failed: {
    lifecycle: "failed",
    executionState: "needs-attention",
    attempt: null,
    priorSnapshot: false,
    hasCandidates: true,
    stale: false,
    scoreUnavailable: false,
  },
  "stale-snapshot": {
    lifecycle: "stale",
    executionState: "running",
    attempt: null,
    priorSnapshot: true,
    hasCandidates: true,
    stale: true,
    scoreUnavailable: false,
  },
  "score-unavailable": {
    lifecycle: "current",
    executionState: "complete",
    attempt: null,
    priorSnapshot: false,
    hasCandidates: true,
    stale: false,
    scoreUnavailable: true,
  },
  legacy: {
    lifecycle: "legacy",
    executionState: "complete",
    attempt: null,
    priorSnapshot: false,
    hasCandidates: true,
    stale: false,
    scoreUnavailable: true,
  },
} satisfies Record<TrialResultsQaScenario, ScenarioConfig>;

export interface StagingTrialResultsQaView {
  scenario: TrialResultsQaScenario;
  presentation: AssessmentPresentation;
  executionState: TrialResultsExecutionState;
  attempt: number | null;
  priorSnapshot: boolean;
}

type QaViewInput = {
  request: Request;
  environment?: string;
  actorId: string;
  patientId: string;
  audience: AssessmentAudience;
};

function isQaScenario(value: string | null): value is TrialResultsQaScenario {
  return QA_SCENARIOS.some((scenario) => scenario === value);
}

function hasQaScope(input: QaViewInput): boolean {
  if (input.environment !== "staging") return false;
  const allowedActor =
    input.actorId === TRIAL_RESULTS_QA_PATIENT_ID ||
    input.actorId === TRIAL_RESULTS_QA_CAREGIVER_ID;
  const allowedPatient =
    input.patientId === TRIAL_RESULTS_QA_PATIENT_ID ||
    input.patientId === TRIAL_RESULTS_QA_PROXY_PATIENT_ID;
  return allowedActor && allowedPatient;
}

function candidate(
  input: {
    id: string;
    nctId: string;
    title: string;
    score: number | null;
    tier: CandidatePresentation["reviewTier"];
    city: string;
    intervention: string;
  },
  stale: boolean,
): CandidatePresentation {
  return {
    id: input.id,
    clusterId: `qa-cluster:${input.nctId}`,
    registryVersionId: `qa-registry:${input.nctId}`,
    title: input.title,
    nctId: input.nctId,
    sourceUrl: `https://clinicaltrials.gov/study/${input.nctId}`,
    relevanceScore: input.score,
    registryUpdatedAt: stale
      ? "2025-01-10T12:00:00.000Z"
      : "2026-08-17T12:00:00.000Z",
    sourceLabel: `ClinicalTrials.gov record ${input.nctId}`,
    briefSummary:
      "A recruiting precision-oncology study evaluating treatment selected by tumor biomarkers.",
    detailedDescription:
      "This study evaluates safety and activity while the study team confirms protocol criteria, current recruitment, and site availability.",
    sponsor: "QA Oncology Research Network",
    travelInformation: [
      `QA Cancer Center: ${input.city}, United States; distance unavailable; remote participation unknown`,
    ],
    reviewTier: input.tier,
    tierReasons: [
      "Diagnosis and biomarker context make this study useful to discuss",
      "The study team must confirm unresolved eligibility details",
    ],
    unknowns: ["Current ECOG performance status", "Current site capacity"],
    conflicts: [],
    criterionFindings: [
      {
        criterionId: `${input.id}-inclusion-1`,
        registryCriterionText:
          "Histologically confirmed advanced solid tumor with an actionable alteration.",
        plainLanguageExplanation:
          "The study requires a confirmed advanced solid tumor and a relevant biomarker.",
        criterionText:
          "Histologically confirmed advanced solid tumor with an actionable alteration.",
        criterionKind: "inclusion",
        state: "met",
        patientEvidenceRefs: [],
        registryEvidenceRef: "qa-public-registry-criterion",
        missingEvidence: [],
        method: "manual-review",
        methodVersion: "qa-browser-fixture/1",
      },
      {
        criterionId: `${input.id}-inclusion-2`,
        registryCriterionText: "ECOG performance status of 0 or 1.",
        plainLanguageExplanation:
          "The study team needs a recent performance-status assessment.",
        criterionText: "ECOG performance status of 0 or 1.",
        criterionKind: "inclusion",
        state: "unknown",
        patientEvidenceRefs: [],
        registryEvidenceRef: "qa-public-registry-criterion",
        missingEvidence: ["Current ECOG performance status"],
        method: "manual-review",
        methodVersion: "qa-browser-fixture/1",
      },
      {
        criterionId: `${input.id}-exclusion-1`,
        registryCriterionText: "No uncontrolled active infection.",
        plainLanguageExplanation:
          "An uncontrolled active infection may prevent participation.",
        criterionText: "No uncontrolled active infection.",
        criterionKind: "exclusion",
        state: "not_met",
        patientEvidenceRefs: [],
        registryEvidenceRef: "qa-public-registry-criterion",
        missingEvidence: [],
        method: "manual-review",
        methodVersion: "qa-browser-fixture/1",
      },
    ],
    orderingFactors: [
      {
        factor: "qa-review-order",
        direction: "higher-first",
        value: input.score,
        missingValueTreatment: "unknown",
        explanation: "Review ordering for browser acceptance only",
      },
    ],
    interventions: [
      {
        sourceName: input.intervention,
        type: "DRUG",
        modalities: ["targeted therapy"],
        mechanisms: ["pathway inhibition"],
        targets: ["tumor biomarker"],
        combination: false,
        provenance: "qa-browser-fixture",
      },
    ],
    phases: ["PHASE2"],
    sites: [
      {
        id: `${input.id}-site`,
        name: "QA Cancer Center",
        status: "RECRUITING",
        country: "United States",
        city: input.city,
        precision: "city",
        remoteParticipation: "unknown",
        contacts: [
          {
            id: `${input.id}-contact`,
            role: "Central study contact",
            name: "Study Team",
            email: "trials@example.invalid",
            phone: "+1 555 010 2026",
            source: "ClinicalTrials.gov",
            retrievedAt: "2026-08-17T12:00:00.000Z",
          },
        ],
      },
    ],
    freshness: stale ? "stale" : "current",
    featured: true,
    accountingState: "featured",
    accountingReason: "Included in the bounded review portfolio",
    safeNextAction:
      "Prepare questions and confirm the current protocol, site status, and every unknown criterion with the qualified care team.",
  };
}

function scenarioPresentation(
  scenario: TrialResultsQaScenario,
  config: ScenarioConfig,
  patientId: string,
  audience: AssessmentAudience,
): AssessmentPresentation {
  const candidates = !config.hasCandidates
    ? []
    : [
        candidate(
          {
            id: "qa-candidate-1",
            nctId: "NCT01234567",
            title: "Biomarker-guided therapy for advanced solid tumors",
            score: config.scoreUnavailable ? null : 87,
            tier: "review-first",
            city: "Seattle",
            intervention: "Pathway inhibitor A",
          },
          config.stale,
        ),
        candidate(
          {
            id: "qa-candidate-2",
            nctId: "NCT07654321",
            title: "Precision combination study for refractory cancer",
            score: config.scoreUnavailable ? null : 72,
            tier: "possible-with-questions",
            city: "Portland",
            intervention: "Targeted combination B",
          },
          config.stale,
        ),
      ];

  return {
    assessmentId: `qa-assessment-${scenario}`,
    patientId,
    contractVersion: "trial-candidate-assessment/1",
    lifecycle: config.lifecycle,
    snapshotId: `qa-snapshot-${scenario}`,
    snapshotCreatedAt: config.stale
      ? "2025-01-10T12:00:00.000Z"
      : "2026-08-17T12:00:00.000Z",
    audience,
    safetyNotice:
      config.lifecycle === "legacy"
        ? `${SCREENING_ONLY_NOTICE} ${LEGACY_ASSESSMENT_NOTICE}`
        : SCREENING_ONLY_NOTICE,
    coverageSummary:
      scenario === "empty"
        ? "ClinicalTrials.gov: complete (0 retained from 0 records)"
        : "ClinicalTrials.gov: complete (2 retained from 12 records)",
    sourceWarnings:
      config.lifecycle === "legacy"
        ? ["Historical Legacy Assessment; use a current assessment for review."]
        : config.stale
          ? ["Registry data and the Patient Snapshot require refresh."]
          : [],
    portfolio: candidates,
    candidatePage: {
      items: candidates,
      total: candidates.length,
      nextCursor: null,
    },
    actions: [
      "view-candidate",
      "create-client-discussion-packet",
      "shortlist-candidate",
    ],
    reviewHistory: [],
  };
}

export function resolveStagingTrialResultsQaView(
  input: QaViewInput,
): StagingTrialResultsQaView | null {
  const scenario = new URL(input.request.url).searchParams.get(
    QA_SCENARIO_PARAM,
  );
  if (!hasQaScope(input) || !isQaScenario(scenario)) return null;
  const config = SCENARIO_CONFIG[scenario];

  return {
    scenario,
    presentation: scenarioPresentation(
      scenario,
      config,
      input.patientId,
      input.audience,
    ),
    executionState: config.executionState,
    attempt: config.attempt,
    priorSnapshot: config.priorSnapshot,
  };
}
