import type { TrialCandidateAssessment } from "./contracts";

export interface LegacyTrialMatchArtifact {
  id: string;
  patientId: string;
  nctId: string;
  trialTitle: string;
  phase: string | null;
  trialStatus: string | null;
  location: string | null;
  missingInformation: string | null;
  matchedAt: Date;
  promptVersion: number;
  schemaVersion: number;
}

export function adaptLegacyTrialMatch(
  legacy: LegacyTrialMatchArtifact,
): TrialCandidateAssessment {
  const assessmentId = `legacy:${legacy.id}`;
  const registryVersionId = `legacy-registry:${legacy.id}`;
  const finding = {
    criterionId: `legacy-unknown:${legacy.id}`,
    criterionText:
      "Legacy score-first criteria are not comparable with the versioned assessment contract",
    criterionKind: "unspecified" as const,
    state: "unknown" as const,
    patientEvidenceRefs: [],
    registryEvidenceRef: `${registryVersionId}#legacy-criteria`,
    missingEvidence: [
      legacy.missingInformation?.trim() ||
        "Reassess against the current governed Patient Snapshot and Registry Version",
    ],
    method: "manual-review" as const,
    methodVersion: `legacy/${legacy.promptVersion}.${legacy.schemaVersion}`,
  };
  const registryVersion = {
    id: registryVersionId,
    source: "ClinicalTrials.gov legacy artifact",
    sourceRecordId: legacy.nctId,
    title: legacy.trialTitle,
    payloadDigest: `legacy-unavailable:${legacy.id}`,
    retrievedAt: legacy.matchedAt.toISOString(),
    freshness: "superseded" as const,
    rawDiseaseTerms: [],
    diseaseAnnotations: [],
    phases: legacy.phase ? [legacy.phase] : [],
    interventions: [],
    sites: legacy.location
      ? [
          {
            id: `legacy-site:${legacy.id}`,
            name: legacy.location,
            status: legacy.trialStatus ?? "unknown",
            precision: "unknown" as const,
            remoteParticipation: "unknown" as const,
            contacts: [],
          },
        ]
      : [],
    criteria: [],
  };
  const candidate = {
    id: `legacy-candidate:${legacy.id}`,
    clusterId: `legacy-cluster:${legacy.nctId}`,
    registryVersionId,
    source: registryVersion.source,
    sourceRecordId: legacy.nctId,
    title: legacy.trialTitle,
    reviewTier: "possible-with-questions" as const,
    tierReasons: [
      "Historical Legacy Assessment; prior numeric ranking is intentionally not mapped",
    ],
    orderingFactors: [],
    criterionFindings: [finding],
    verifiedConflicts: [],
    interventions: [],
    phases: registryVersion.phases,
    sites: registryVersion.sites,
    freshness: "superseded" as const,
    featured: false,
    accountingState: "unresolved" as const,
    accountingReason:
      "Historical artifact retained for audit; use a new assessment for current screening",
  };
  return {
    id: assessmentId,
    patientId: legacy.patientId,
    snapshotId: `legacy-snapshot:${legacy.id}`,
    createdAt: legacy.matchedAt.toISOString(),
    contractVersion: "trial-candidate-assessment/legacy-adapter-1",
    lifecycle: "legacy",
    policyVersions: {
      conflict: "legacy-unavailable",
      ranking: "legacy-score-intentionally-omitted",
      portfolio: "legacy-unavailable",
      terminology: "legacy-unavailable",
    },
    patientSnapshot: {
      id: `legacy-snapshot:${legacy.id}`,
      patientId: legacy.patientId,
      createdAt: legacy.matchedAt.toISOString(),
      evidence: [],
    },
    registryVersions: [registryVersion],
    registryVersionIds: [registryVersionId],
    coverage: [
      {
        source: registryVersion.source,
        status: "unavailable",
        queries: [],
        pagesFetched: 0,
        recordsSeen: 1,
        retainedRecords: 1,
        retries: 0,
        limits: ["Legacy discovery coverage was not recorded"],
        failures: [],
        startedAt: legacy.matchedAt.toISOString(),
        completedAt: legacy.matchedAt.toISOString(),
      },
    ],
    candidates: [candidate],
    portfolio: [],
    sourceWarnings: [
      "Historical Legacy Assessment: coverage, score, and eligibility conclusions are non-comparable and intentionally omitted",
    ],
    generatedBy: "model-assisted",
  };
}
