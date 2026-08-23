import {
  applyModelCriterionFindings,
  type ModelFindingOutput,
} from "./assessment";
import type {
  CandidateEligibilityAssessment,
  CriterionFinding,
  PatientEvidence,
  RegistryCriterion,
  TrialCandidate,
  TrialCandidateAssessment,
} from "./contracts";
import { TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT } from "./contracts";

export const ELIGIBILITY_ASSESSMENT_POLICY_VERSION =
  "eligibility-assessment/1" as const;
export const ELIGIBILITY_ASSESSMENT_DEFAULT_BATCH_SIZE = 2;
export const ELIGIBILITY_ASSESSMENT_CANDIDATE_LIMIT = 10;

export interface EligibilityAssessmentTask {
  baseAssessmentId: string;
  candidateId: string;
  registryVersionId: string;
  registryDigest: string;
  patientManifestDigest: string;
  criteria: RegistryCriterion[];
  patientEvidence: PatientEvidence[];
}

export interface EligibilityAssessmentBatch {
  id: string;
  baseAssessmentId: string;
  sequence: number;
  tasks: EligibilityAssessmentTask[];
}

export interface EligibilityAssessmentBatchResult {
  id: string;
  baseAssessmentId: string;
  sequence: number;
  status: "complete" | "partial" | "failed";
  candidates: Array<{
    candidateId: string;
    registryVersionId: string;
    registryDigest: string;
    patientManifestDigest: string;
    status: "complete" | "partial" | "failed";
    findings: CriterionFinding[];
    coverage: CandidateEligibilityAssessment;
  }>;
}

export type EligibilityAssessmentExecutor = (input: {
  modelVersion: string;
  promptVersion: string;
  tasks: EligibilityAssessmentTask[];
}) => Promise<
  Record<string, { outputs: ModelFindingOutput[] | null; failureCode?: string }>
>;

function selectedCandidates(
  assessment: TrialCandidateAssessment,
): TrialCandidate[] {
  const selected = new Set([
    ...assessment.portfolio.map((candidate) => candidate.id),
    ...assessment.candidates
      .slice(0, ELIGIBILITY_ASSESSMENT_CANDIDATE_LIMIT)
      .map((candidate) => candidate.id),
  ]);
  return assessment.candidates.filter((candidate) =>
    selected.has(candidate.id),
  );
}

export function planEligibilityAssessmentBatches(input: {
  assessment: TrialCandidateAssessment;
  batchSize?: number;
}): EligibilityAssessmentBatch[] {
  const manifestDigest =
    input.assessment.patientSnapshot.metadata?.manifestDigest;
  if (!manifestDigest) {
    throw new Error("eligibility-assessment-patient-manifest-required");
  }
  if (
    input.assessment.patientSnapshot.metadata?.manifestPolicyVersion !==
    "patient-evidence-manifest/3"
  ) {
    throw new Error("eligibility-assessment-v3-patient-manifest-required");
  }
  const versions = new Map(
    input.assessment.registryVersions.map((version) => [version.id, version]),
  );
  const tasks = selectedCandidates(input.assessment).map((candidate) => {
    const version = versions.get(candidate.registryVersionId);
    if (!version) throw new Error("eligibility-assessment-registry-required");
    return {
      baseAssessmentId: input.assessment.id,
      candidateId: candidate.id,
      registryVersionId: version.id,
      registryDigest: version.payloadDigest,
      patientManifestDigest: manifestDigest,
      criteria: version.criteria.filter(
        (criterion) => criterion.assessmentScope !== "audit-only",
      ),
      patientEvidence: input.assessment.patientSnapshot.evidence.filter(
        (evidence) =>
          evidence.contradiction === "none" &&
          (evidence.permittedUse === "trial-screening" ||
            evidence.permittedUse === "eligibility-drafting"),
      ),
    } satisfies EligibilityAssessmentTask;
  });
  const batchSize = Math.max(
    1,
    Math.min(
      10,
      Math.floor(input.batchSize ?? ELIGIBILITY_ASSESSMENT_DEFAULT_BATCH_SIZE),
    ),
  );
  const batches: EligibilityAssessmentBatch[] = [];
  for (let start = 0; start < tasks.length; start += batchSize) {
    const sequence = batches.length;
    batches.push({
      id: `${input.assessment.id}:eligibility:${String(sequence).padStart(4, "0")}`,
      baseAssessmentId: input.assessment.id,
      sequence,
      tasks: tasks.slice(start, start + batchSize),
    });
  }
  return batches;
}

function coverageFor(input: {
  task: EligibilityAssessmentTask;
  findings: CriterionFinding[];
  status: "complete" | "partial" | "failed";
  modelVersion: string;
  promptVersion: string;
  failureCode?: string;
}): CandidateEligibilityAssessment {
  const automatic = input.findings.filter(
    (finding) => finding.reviewState === "automatic-unconfirmed",
  );
  return {
    policyVersion: ELIGIBILITY_ASSESSMENT_POLICY_VERSION,
    status: input.status,
    assessedCriteria: automatic.length,
    totalCriteria: input.task.criteria.length,
    automaticSupportedCount: automatic.filter(
      (finding) =>
        finding.criterionKind === "inclusion" && finding.state === "met",
    ).length,
    automaticPossibleExclusionCount: automatic.filter(
      (finding) =>
        (finding.criterionKind === "exclusion" && finding.state === "met") ||
        (finding.criterionKind === "inclusion" && finding.state === "not_met"),
    ).length,
    automaticUnknownCount: automatic.filter(
      (finding) => finding.state === "unknown",
    ).length,
    modelVersion: input.modelVersion,
    promptVersion: input.promptVersion,
    ...(input.failureCode ? { failureCodes: [input.failureCode] } : {}),
  };
}

/**
 * Publication is deliberately last. If validation, artifact persistence, or
 * marker publication fails, the immutable base assessment remains current.
 */
export async function publishEligibilityAssessmentSuccessor(input: {
  baseAssessment: TrialCandidateAssessment;
  batches: EligibilityAssessmentBatchResult[];
  successorId: string;
  createdAt: string;
  publish: (assessment: TrialCandidateAssessment) => Promise<void>;
}): Promise<TrialCandidateAssessment> {
  const successor = finalizeEligibilityAssessment(input);
  await input.publish(successor);
  return successor;
}

function failedFindings(input: {
  task: EligibilityAssessmentTask;
  modelVersion: string;
  promptVersion: string;
}): CriterionFinding[] {
  return applyModelCriterionFindings({
    criteria: input.task.criteria,
    patientEvidence: input.task.patientEvidence,
    registryVersionId: input.task.registryVersionId,
    modelVersion: input.modelVersion,
    promptVersion: input.promptVersion,
    requireRationale: true,
    outputs: null,
  });
}

export async function assessEligibilityBatch(input: {
  batch: EligibilityAssessmentBatch;
  modelVersion: string;
  promptVersion: string;
  executor: EligibilityAssessmentExecutor;
  timeoutMs?: number;
}): Promise<EligibilityAssessmentBatchResult> {
  const timeoutMs = Math.max(1, input.timeoutMs ?? 30_000);
  let response: Awaited<ReturnType<EligibilityAssessmentExecutor>> | null =
    null;
  let batchFailure = "eligibility-assessment-failed";
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    response = await Promise.race([
      input.executor({
        modelVersion: input.modelVersion,
        promptVersion: input.promptVersion,
        tasks: input.batch.tasks,
      }),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(
          () => reject(new Error("eligibility-assessment-timeout")),
          timeoutMs,
        );
      }),
    ]);
  } catch (error) {
    batchFailure =
      error instanceof Error &&
      error.message === "eligibility-assessment-timeout"
        ? error.message
        : batchFailure;
  } finally {
    if (timeout !== undefined) clearTimeout(timeout);
  }

  const candidates = input.batch.tasks.map((task) => {
    const result = response?.[task.candidateId];
    const findings = result
      ? applyModelCriterionFindings({
          criteria: task.criteria,
          patientEvidence: task.patientEvidence,
          registryVersionId: task.registryVersionId,
          modelVersion: input.modelVersion,
          promptVersion: input.promptVersion,
          requireRationale: true,
          outputs: result.outputs,
        })
      : failedFindings({
          task,
          modelVersion: input.modelVersion,
          promptVersion: input.promptVersion,
        });
    const validationFailed = findings.some((finding) =>
      finding.missingEvidence.some((message) =>
        /omitted|failed evidence validation/iu.test(message),
      ),
    );
    const status: "complete" | "partial" | "failed" = !result
      ? "failed"
      : result.failureCode || validationFailed
        ? "partial"
        : "complete";
    const failureCode =
      result?.failureCode ?? (!result ? batchFailure : undefined);
    return {
      candidateId: task.candidateId,
      registryVersionId: task.registryVersionId,
      registryDigest: task.registryDigest,
      patientManifestDigest: task.patientManifestDigest,
      status,
      findings,
      coverage: coverageFor({
        task,
        findings,
        status,
        modelVersion: input.modelVersion,
        promptVersion: input.promptVersion,
        failureCode,
      }),
    };
  });
  const status = candidates.every(
    (candidate) => candidate.status === "complete",
  )
    ? "complete"
    : candidates.every((candidate) => candidate.status === "failed")
      ? "failed"
      : "partial";
  return {
    id: input.batch.id,
    baseAssessmentId: input.batch.baseAssessmentId,
    sequence: input.batch.sequence,
    status,
    candidates,
  };
}

export async function enqueueEligibilityAssessmentBatches(
  queue: Pick<Queue<EligibilityAssessmentBatch>, "sendBatch">,
  batches: EligibilityAssessmentBatch[],
): Promise<void> {
  for (let start = 0; start < batches.length; start += 100) {
    await queue.sendBatch(
      batches.slice(start, start + 100).map((body) => ({ body })),
    );
  }
}

export function finalizeEligibilityAssessment(input: {
  baseAssessment: TrialCandidateAssessment;
  batches: EligibilityAssessmentBatchResult[];
  successorId: string;
  createdAt: string;
}): TrialCandidateAssessment {
  const expected = selectedCandidates(input.baseAssessment).map(
    (candidate) => candidate.id,
  );
  const results = input.batches.flatMap((batch) => {
    if (batch.baseAssessmentId !== input.baseAssessment.id) {
      throw new Error("eligibility-assessment-batch-lineage-mismatch");
    }
    return batch.candidates;
  });
  const byCandidate = new Map(
    results.map((result) => [result.candidateId, result]),
  );
  if (
    results.length !== byCandidate.size ||
    expected.some((candidateId) => !byCandidate.has(candidateId)) ||
    results.some((result) => !expected.includes(result.candidateId))
  ) {
    throw new Error("eligibility-assessment-batch-coverage-incomplete");
  }
  const manifestDigest =
    input.baseAssessment.patientSnapshot.metadata?.manifestDigest;
  const versions = new Map(
    input.baseAssessment.registryVersions.map((version) => [
      version.id,
      version,
    ]),
  );
  if (!manifestDigest) {
    throw new Error("eligibility-assessment-patient-manifest-required");
  }
  if (
    input.baseAssessment.patientSnapshot.metadata?.manifestPolicyVersion !==
    "patient-evidence-manifest/3"
  ) {
    throw new Error("eligibility-assessment-v3-patient-manifest-required");
  }
  const candidates = input.baseAssessment.candidates.map((candidate) => {
    const result = byCandidate.get(candidate.id);
    if (!result) {
      return {
        ...candidate,
        eligibilityAssessment: {
          policyVersion: ELIGIBILITY_ASSESSMENT_POLICY_VERSION,
          status: "not-requested",
          assessedCriteria: 0,
          totalCriteria: 0,
          automaticSupportedCount: 0,
          automaticPossibleExclusionCount: 0,
          automaticUnknownCount: 0,
        },
      } satisfies TrialCandidate;
    }
    const version = versions.get(candidate.registryVersionId);
    if (
      !version ||
      result.registryVersionId !== version.id ||
      result.registryDigest !== version.payloadDigest ||
      result.patientManifestDigest !== manifestDigest
    ) {
      throw new Error("eligibility-assessment-source-digest-mismatch");
    }
    const automaticByCriterion = new Map(
      result.findings.map((finding) => [finding.criterionId, finding]),
    );
    return {
      ...candidate,
      criterionFindings: candidate.criterionFindings.map((finding) =>
        finding.method === "deterministic" && finding.state !== "unknown"
          ? finding
          : (automaticByCriterion.get(finding.criterionId) ?? finding),
      ),
      eligibilityAssessment: result.coverage,
    } satisfies TrialCandidate;
  });
  const byId = new Map(
    candidates.map((candidate) => [candidate.id, candidate]),
  );
  return {
    ...input.baseAssessment,
    id: input.successorId,
    supersedesAssessmentId: input.baseAssessment.id,
    createdAt: input.createdAt,
    contractVersion: TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT,
    policyVersions: {
      ...input.baseAssessment.policyVersions,
      patientEvidence: "patient-evidence-manifest/3",
      eligibilityAssessment: ELIGIBILITY_ASSESSMENT_POLICY_VERSION,
      ranking: "ranking/3",
    },
    candidates,
    portfolio: input.baseAssessment.portfolio.map((candidate) => {
      const successor = byId.get(candidate.id);
      if (!successor)
        throw new Error("eligibility-assessment-portfolio-mismatch");
      return successor;
    }),
    generatedBy: "mixed",
  };
}
