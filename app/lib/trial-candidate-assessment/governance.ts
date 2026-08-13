import { runTrialCandidateAssessment } from "./assessment";
import type {
  AssessmentLifecycle,
  CriterionFinding,
  RegistryCriterion,
  RegistryVersion,
  TrialAssessmentJobInput,
} from "./contracts";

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

export interface ModelFindingOutput {
  criterionId: string;
  state: "met" | "not_met" | "unknown";
  patientEvidenceRefs: string[];
  registryEvidenceRef: string;
}

export function applyModelCriterionFindings(input: {
  criteria: RegistryCriterion[];
  patientEvidenceIds: string[];
  registryVersionId: string;
  modelVersion: string;
  outputs: ModelFindingOutput[] | null;
}): CriterionFinding[] {
  const evidenceIds = new Set(input.patientEvidenceIds);
  const outputs = input.outputs ?? [];
  return input.criteria.map((criterion) => {
    const matches = outputs.filter(
      (output) => output.criterionId === criterion.id,
    );
    const expectedRegistryRef = `${input.registryVersionId}#${criterion.id}`;
    const output = matches[0];
    const omitted = matches.length === 0;
    const invalid =
      matches.length !== 1 ||
      !output ||
      output.registryEvidenceRef !== expectedRegistryRef ||
      output.patientEvidenceRefs.some(
        (reference) => !evidenceIds.has(reference),
      );
    if (invalid) {
      return {
        criterionId: criterion.id,
        criterionText: criterion.text,
        criterionKind: criterion.kind,
        state: "unknown",
        patientEvidenceRefs: [],
        registryEvidenceRef: expectedRegistryRef,
        missingEvidence: [
          omitted
            ? "Model output omitted this criterion"
            : "Model output failed evidence validation",
        ],
        method: "model-assisted",
        methodVersion: input.modelVersion,
      };
    }
    return {
      criterionId: criterion.id,
      criterionText: criterion.text,
      criterionKind: criterion.kind,
      state: output.state,
      patientEvidenceRefs: output.patientEvidenceRefs,
      registryEvidenceRef: output.registryEvidenceRef,
      missingEvidence:
        output.state === "unknown" ? ["Model assessment was inconclusive"] : [],
      method: "model-assisted",
      methodVersion: input.modelVersion,
    };
  });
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
