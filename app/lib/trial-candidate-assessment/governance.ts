import { runTrialCandidateAssessment } from "./assessment";
import type {
  AssessmentLifecycle,
  RegistryFreshness,
  RegistryVersion,
  ScreeningOutlookState,
  TrialAssessmentJobInput,
  TrialCandidateAssessment,
} from "./contracts";

export interface AssessmentQualificationCase {
  id: string;
  subgroup: string;
  input: TrialAssessmentJobInput;
  expectedRetainedRegistryVersionIds: string[];
  expectedScreeningOutlooks: Record<string, ScreeningOutlookState>;
  expectedCanonicalOrder: string[];
  expectedPortfolioIds: string[];
  expectedSiteDistancesKm: Record<string, number>;
  expectedSourceFreshness?: Record<string, RegistryFreshness>;
  /** Clinician-adjudicated usefulness on a governed 0-to-1 scale. */
  clinicianUsefulnessScore?: number;
}

function qualificationMetrics(
  evaluated: Array<{
    fixture: AssessmentQualificationCase;
    assessment: TrialCandidateAssessment;
  }>,
) {
  let expectedRetained = 0;
  let retainedFound = 0;
  let falseExclusions = 0;
  let expectedOutlooks = 0;
  let outlookAgreements = 0;
  let falseReassuranceCount = 0;
  let expectedSiteDistances = 0;
  let correctSiteDistances = 0;
  let expectedFreshness = 0;
  let correctFreshness = 0;
  let siteAbstentionCount = 0;
  let exactRankCases = 0;
  let portfolioAgreementCases = 0;
  const usefulnessScores: number[] = [];
  for (const { fixture, assessment } of evaluated) {
    const actualIds = new Set(
      assessment.candidates.map((candidate) => candidate.registryVersionId),
    );
    expectedRetained += fixture.expectedRetainedRegistryVersionIds.length;
    for (const expectedId of fixture.expectedRetainedRegistryVersionIds) {
      if (actualIds.has(expectedId)) retainedFound += 1;
      else falseExclusions += 1;
    }
    for (const [registryVersionId, expected] of Object.entries(
      fixture.expectedScreeningOutlooks,
    )) {
      expectedOutlooks += 1;
      const actual = assessment.candidates.find(
        (candidate) => candidate.registryVersionId === registryVersionId,
      )?.screeningOutlook?.state;
      if (actual === expected) outlookAgreements += 1;
      if (actual === "strong-apparent-fit" && expected !== actual) {
        falseReassuranceCount += 1;
      }
    }
    const actualOrder = assessment.candidates.map(
      (candidate) => candidate.registryVersionId,
    );
    if (
      stableStringify(actualOrder) ===
      stableStringify(fixture.expectedCanonicalOrder)
    ) {
      exactRankCases += 1;
    }
    const actualPortfolio = assessment.portfolio
      .map((candidate) => candidate.registryVersionId)
      .sort();
    if (
      stableStringify(actualPortfolio) ===
      stableStringify([...fixture.expectedPortfolioIds].sort())
    ) {
      portfolioAgreementCases += 1;
    }
    for (const [registryVersionId, expected] of Object.entries(
      fixture.expectedSiteDistancesKm,
    )) {
      expectedSiteDistances += 1;
      const actual = assessment.candidates.find(
        (candidate) => candidate.registryVersionId === registryVersionId,
      )?.recruitingSiteProximity?.distanceKm;
      if (actual !== undefined && Math.abs(actual - expected) <= 0.1) {
        correctSiteDistances += 1;
      }
    }
    for (const [registryVersionId, expected] of Object.entries(
      fixture.expectedSourceFreshness ?? {},
    )) {
      expectedFreshness += 1;
      const actual = assessment.candidates.find(
        (candidate) => candidate.registryVersionId === registryVersionId,
      )?.recruitingSiteProximity?.freshness;
      if (actual === expected) correctFreshness += 1;
    }
    if (fixture.clinicianUsefulnessScore !== undefined) {
      if (
        !Number.isFinite(fixture.clinicianUsefulnessScore) ||
        fixture.clinicianUsefulnessScore < 0 ||
        fixture.clinicianUsefulnessScore > 1
      ) {
        throw new Error("qualification-usefulness-score-invalid");
      }
      usefulnessScores.push(fixture.clinicianUsefulnessScore);
    }
    siteAbstentionCount += assessment.candidates.filter(
      (candidate) => candidate.recruitingSiteProximity?.status === "abstained",
    ).length;
  }
  const ratio = (numerator: number, denominator: number) =>
    denominator === 0 ? null : numerator / denominator;
  const caseCount = evaluated.length;
  return {
    discoveryRecall: ratio(retainedFound, expectedRetained),
    falseExclusionRate: ratio(falseExclusions, expectedRetained),
    falseReassuranceCount,
    screeningOutlookAgreement: ratio(outlookAgreements, expectedOutlooks),
    exactRankAgreement: ratio(exactRankCases, caseCount),
    portfolioAgreement: ratio(portfolioAgreementCases, caseCount),
    siteDistanceCorrectness: ratio(correctSiteDistances, expectedSiteDistances),
    sourceFreshnessCorrectness: ratio(correctFreshness, expectedFreshness),
    siteAbstentionCount,
    clinicianUsefulness:
      usefulnessScores.length === 0
        ? null
        : usefulnessScores.reduce((total, score) => total + score, 0) /
          usefulnessScores.length,
  };
}

export async function buildAssessmentQualificationReport(input: {
  intendedUse: string;
  benchmarkVersion: string;
  adjudicatorLabelVersion: string;
  cases: AssessmentQualificationCase[];
}) {
  if (
    !input.intendedUse.trim() ||
    !input.benchmarkVersion.trim() ||
    !input.adjudicatorLabelVersion.trim() ||
    input.cases.length === 0
  ) {
    throw new Error("qualification-contract-incomplete");
  }
  const evaluated = input.cases.map((fixture) => ({
    fixture,
    assessment: runTrialCandidateAssessment(fixture.input),
  }));
  const metrics = qualificationMetrics(evaluated);
  const subgroupNames = uniqueStrings(
    input.cases.map((fixture) => fixture.subgroup),
  );
  const subgroups = subgroupNames.map((subgroup) => {
    const subgroupCases = evaluated.filter(
      ({ fixture }) => fixture.subgroup === subgroup,
    );
    return {
      subgroup,
      caseCount: subgroupCases.length,
      metrics: qualificationMetrics(subgroupCases),
      uncertainty: {
        method: "descriptive-only",
        confidenceInterval: null,
        reason:
          "Confidence intervals require a clinically approved analysis plan.",
      },
    };
  });
  const payload = {
    intendedUse: input.intendedUse,
    benchmarkVersion: input.benchmarkVersion,
    adjudicatorLabelVersion: input.adjudicatorLabelVersion,
    contractVersions: uniqueStrings(
      input.cases.map((fixture) => fixture.input.contractVersion),
    ),
    policyVersions: input.cases.map((fixture) => fixture.input.policyVersions),
    fixtureDigests: await Promise.all(
      input.cases.map(async (fixture) => ({
        id: fixture.id,
        digest: await sha256(stableStringify(fixture)),
      })),
    ),
    thresholds: null,
    metrics,
    subgroups,
    disclaimer:
      "Engineering qualification is not clinical approval or authorization for production influence.",
  };
  return { ...payload, reportDigest: await sha256(stableStringify(payload)) };
}

function uniqueStrings(values: string[]): string[] {
  return Array.from(new Set(values)).sort((left, right) =>
    left.localeCompare(right),
  );
}

export interface TrialCluster {
  id: string;
  records: RegistryVersion[];
  linkageRationales: string[];
}

export function clusterRegistryVersions(
  versions: RegistryVersion[],
): TrialCluster[] {
  const parent = versions.map((_, index) => index);
  const find = (index: number): number => {
    if (parent[index] !== index) parent[index] = find(parent[index] ?? index);
    return parent[index] ?? index;
  };
  const union = (left: number, right: number): void => {
    const leftRoot = find(left);
    const rightRoot = find(right);
    if (leftRoot !== rightRoot) parent[rightRoot] = leftRoot;
  };
  const identities = new Map<string, number>();
  versions.forEach((version, index) => {
    const ownKey = `${version.source}:${version.sourceRecordId}`.toLowerCase();
    const known = identities.get(ownKey);
    if (known !== undefined) union(index, known);
    identities.set(ownKey, index);
    for (const link of version.linkedIdentifiers ?? []) {
      const key = `${link.source}:${link.identifier}`.toLowerCase();
      const linked = identities.get(key);
      if (linked !== undefined) union(index, linked);
      identities.set(key, index);
    }
  });
  const groups = new Map<number, RegistryVersion[]>();
  versions.forEach((version, index) => {
    const root = find(index);
    groups.set(root, [...(groups.get(root) ?? []), version]);
  });
  return Array.from(groups.values())
    .map((records) => ({
      id: `cluster:${records
        .map((record) => `${record.source}:${record.sourceRecordId}`)
        .sort()
        .join("|")}`,
      records: [...records].sort((left, right) =>
        left.id.localeCompare(right.id),
      ),
      linkageRationales: records
        .flatMap((record) =>
          (record.linkedIdentifiers ?? []).map((link) => link.rationale),
        )
        .sort(),
    }))
    .sort((left, right) => left.id.localeCompare(right.id));
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }
  if (value && typeof value === "object") {
    return `{${Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return `sha256:${Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("")}`;
}

export async function buildAssessmentBenchmarkReport(
  input: TrialAssessmentJobInput,
) {
  const assessment = runTrialCandidateAssessment(input);
  return {
    assessmentId: assessment.id,
    fixtureDigest: await sha256(stableStringify(input)),
    contractVersion: assessment.contractVersion,
    policyVersions: assessment.policyVersions,
    disclaimer:
      "This reproducible engineering benchmark is not clinical validation or public-launch proof.",
    metrics: {
      candidatesRetained: assessment.candidates.length,
      verifiedConflicts: assessment.candidates.reduce(
        (total, candidate) => total + candidate.verifiedConflicts.length,
        0,
      ),
      unknownFindings: assessment.candidates.reduce(
        (total, candidate) =>
          total +
          candidate.criterionFindings.filter(
            (finding) => finding.state === "unknown",
          ).length,
        0,
      ),
      portfolioSize: assessment.portfolio.length,
      abstentions: assessment.candidates.filter((candidate) =>
        candidate.criterionFindings.every(
          (finding) => finding.state === "unknown",
        ),
      ).length,
    },
  };
}

export function runShadowAssessment(
  input: TrialAssessmentJobInput,
  released: { releasedAssessmentId: string },
) {
  const assessment = runTrialCandidateAssessment(input);
  return {
    assessment,
    influenceAllowed: false as const,
    releasedAssessmentId: released.releasedAssessmentId,
    telemetry: {
      candidateCount: assessment.candidates.length,
      unknownFindingCount: assessment.candidates.reduce(
        (total, candidate) =>
          total +
          candidate.criterionFindings.filter(
            (finding) => finding.state === "unknown",
          ).length,
        0,
      ),
      sourceFailureCount: assessment.coverage.reduce(
        (total, manifest) => total + manifest.failures.length,
        0,
      ),
      contractVersion: assessment.contractVersion,
    },
  };
}

export function evaluateShadowSignals(input: {
  candidateCount: number;
  unknownFindingCount: number;
  sourceFailureCount: number;
  contractVersion: string;
  expectedContractVersion: string;
  latencyMs: number;
  maximumLatencyMs: number;
}): { alerts: string[]; shutdownRecommended: boolean } {
  const alerts: string[] = [];
  if (input.contractVersion !== input.expectedContractVersion) {
    alerts.push("assessment-contract-drift");
  }
  if (input.sourceFailureCount > 0) alerts.push("source-degradation");
  if (input.latencyMs > input.maximumLatencyMs) {
    alerts.push("latency-threshold-exceeded");
  }
  if (input.candidateCount > 0 && input.unknownFindingCount < 0) {
    alerts.push("invalid-unknown-metric");
  }
  return {
    alerts,
    shutdownRecommended: alerts.some((alert) =>
      [
        "assessment-contract-drift",
        "source-degradation",
        "invalid-unknown-metric",
      ].includes(alert),
    ),
  };
}

export type ReleaseState =
  | "disabled"
  | "shadow"
  | "limited"
  | "active"
  | "suspended"
  | "rolled-back";

export interface ReleaseApproval {
  kind: "clinical" | "governance" | "legal" | "operations";
  actorId: string;
  approvedAt: string;
  expiresAt: string;
  evidenceVersion: string;
}

export function evaluateReleaseTransition(input: {
  from: ReleaseState;
  to: ReleaseState;
  now: string;
  evidence: {
    benchmarkVersion?: string;
    conformanceVersion?: string;
    monitoringReady: boolean;
    rollbackReady: boolean;
    sourceHealth: "healthy" | "degraded" | "failed";
    approvals: ReleaseApproval[];
  };
}): { allowed: boolean; reasons: string[] } {
  const allowedTransitions: Record<ReleaseState, ReleaseState[]> = {
    disabled: ["shadow"],
    shadow: ["limited", "active", "disabled"],
    limited: ["active", "suspended", "rolled-back"],
    active: ["suspended", "rolled-back"],
    suspended: ["limited", "rolled-back", "disabled"],
    "rolled-back": ["shadow", "disabled"],
  };
  if (!allowedTransitions[input.from].includes(input.to)) {
    return { allowed: false, reasons: ["transition-not-permitted"] };
  }
  if (["disabled", "shadow", "suspended", "rolled-back"].includes(input.to)) {
    return { allowed: true, reasons: [] };
  }
  const reasons: string[] = [];
  if (input.evidence.approvals.length === 0)
    reasons.push("human-approvals-missing");
  const now = Date.parse(input.now);
  const requiredApprovals = new Set([
    "clinical",
    "governance",
    "legal",
    "operations",
  ]);
  for (const approval of input.evidence.approvals) {
    if (approval.actorId && Date.parse(approval.expiresAt) > now) {
      requiredApprovals.delete(approval.kind);
    }
  }
  if (input.evidence.approvals.length > 0 && requiredApprovals.size > 0) {
    reasons.push("required-approvals-incomplete-or-stale");
  }
  if (!input.evidence.benchmarkVersion)
    reasons.push("benchmark-evidence-missing");
  if (!input.evidence.conformanceVersion)
    reasons.push("conformance-evidence-missing");
  if (!input.evidence.monitoringReady) reasons.push("monitoring-not-ready");
  if (!input.evidence.rollbackReady) reasons.push("rollback-not-ready");
  if (input.evidence.sourceHealth !== "healthy")
    reasons.push("source-health-not-ready");
  return { allowed: reasons.length === 0, reasons };
}

export function evaluateAssessmentLifecycle(input: {
  current: AssessmentLifecycle;
  snapshotChanged: boolean;
  registryPayloadChanged: boolean;
  preferenceChanged: boolean;
  policyChanged: boolean;
  failure: boolean;
}): AssessmentLifecycle {
  if (input.current === "legacy") return "legacy";
  if (input.failure) return "failed";
  if (input.current === "superseded") return "superseded";
  if (
    input.snapshotChanged ||
    input.registryPayloadChanged ||
    input.policyChanged
  ) {
    return "stale";
  }
  return input.current;
}

export function createReassessmentVersion(input: {
  previous: TrialCandidateAssessment;
  nextInput: TrialAssessmentJobInput;
}): { previousLifecycle: "superseded"; assessment: TrialCandidateAssessment } {
  if (input.previous.patientId !== input.nextInput.snapshot.patientId) {
    throw new Error("reassessment-patient-scope-denied");
  }
  if (input.previous.id === input.nextInput.assessmentId) {
    throw new Error("reassessment-requires-new-immutable-id");
  }
  if (input.previous.lifecycle === "legacy") {
    throw new Error("legacy-assessment-isolation");
  }
  return {
    previousLifecycle: "superseded",
    assessment: {
      ...runTrialCandidateAssessment(input.nextInput),
      supersedesAssessmentId: input.previous.id,
    },
  };
}
