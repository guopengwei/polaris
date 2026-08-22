import { desc, eq, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
  trialCandidateShadowRuns,
  trialRegistrySourceAdmissions,
} from "~/lib/database/schema";
import {
  clusterRegistryVersions,
  generateCandidateCorpus,
  type RegistrySourceAdmission,
  runTrialCandidateAssessment,
  saveReassessmentVersion,
  saveTrialCandidateAssessment,
  TRIAL_CANDIDATE_ASSESSMENT_CONTRACT,
  type TrialAssessmentJobInput,
  type TrialCandidateAssessment,
  validateSourceAdmission,
} from "~/lib/trial-candidate-assessment";
import {
  type ClinicalTrialsGovDiscoveryPlan,
  retrieveClinicalTrialsGovLanes,
} from "./clinical-trials-gov-candidate-source.server";

export interface AssessmentSourceInput {
  admissionId: string;
  source: "ClinicalTrials.gov";
  discoveryPlan: ClinicalTrialsGovDiscoveryPlan;
}

export interface TrialCandidateAssessmentGenerationInput
  extends Omit<TrialAssessmentJobInput, "sources" | "registryVersions"> {
  sources: AssessmentSourceInput[];
  releasedAssessmentId: string;
}

export interface TrialCandidateAssessmentGenerationResult {
  assessment: TrialCandidateAssessment;
  influenceAllowed: false;
  releasedAssessmentId: string;
  telemetry: {
    candidateCount: number;
    unknownFindingCount: number;
    sourceFailureCount: number;
    abstentionCount: number;
    partialSourceCount: number;
    durationMs: number;
    contractVersion: string;
    status: "healthy" | "warning" | "shutdown";
    schemaDrift: boolean;
  };
}

export interface GenerationOptions {
  fetcher?: typeof fetch;
  notify?: (input: {
    severity: "warning" | "critical";
    kind: string;
    message: string;
    context: Record<string, string | number | boolean>;
  }) => Promise<void>;
}

function admittedSource(
  row: typeof trialRegistrySourceAdmissions.$inferSelect,
): RegistrySourceAdmission {
  if (!/^sha256:[a-f0-9]{64}$/i.test(row.evidenceDigest)) {
    throw new Error("registry-admission-evidence-digest-invalid");
  }
  return {
    source: row.source,
    permittedUse: row.permittedUse,
    approvedBy: row.approvedBy,
    approvedAt: row.approvedAt.toISOString(),
    legalEvidenceId: row.legalEvidenceId,
    refreshExpectationHours: row.refreshExpectationHours,
    accountableOwner: row.accountableOwner,
    enabled: row.enabled,
  };
}

async function createAndSaveTrialCandidateAssessment(
  db: DrizzleD1Database<typeof schema>,
  input: TrialCandidateAssessmentGenerationInput,
  mode: "active" | "shadow",
  options: GenerationOptions = {},
) {
  const startedAt = Date.now();
  if (mode === "shadow" && !input.releasedAssessmentId) {
    throw new Error("shadow-released-assessment-required");
  }
  if (input.sources.length === 0) throw new Error("registry-source-required");
  const generated = [];
  for (const sourceInput of input.sources) {
    const admissionRow = await db.query.trialRegistrySourceAdmissions.findFirst(
      { where: eq(trialRegistrySourceAdmissions.id, sourceInput.admissionId) },
    );
    if (!admissionRow || admissionRow.source !== sourceInput.source) {
      throw new Error("registry-source-admission-mismatch");
    }
    validateSourceAdmission(admittedSource(admissionRow));
    const retrievalStartedAt = new Date().toISOString();
    const lanes = await retrieveClinicalTrialsGovLanes({
      plan: sourceInput.discoveryPlan,
      retrievedAt: input.createdAt,
      fetcher: options.fetcher,
    });
    generated.push(
      generateCandidateCorpus({
        source: sourceInput.source,
        startedAt: retrievalStartedAt,
        completedAt: new Date().toISOString(),
        lanes,
      }),
    );
  }
  const versionsById = new Map<
    string,
    (typeof generated)[number]["registryVersions"][number]
  >();
  for (const version of generated.flatMap(
    (result) => result.registryVersions,
  )) {
    const existing = versionsById.get(version.id);
    if (existing && existing.payloadDigest !== version.payloadDigest) {
      throw new Error("registry-version-id-digest-conflict");
    }
    versionsById.set(version.id, version);
  }
  const clusteredVersions = clusterRegistryVersions(
    Array.from(versionsById.values()),
  ).flatMap((cluster) =>
    cluster.records.map((version) => ({ ...version, clusterId: cluster.id })),
  );
  const generatedAssessment = runTrialCandidateAssessment({
    ...input,
    sources: generated.map((result) => result.coverage),
    registryVersions: clusteredVersions,
  });
  const assessment =
    mode === "active" && input.releasedAssessmentId
      ? {
          ...generatedAssessment,
          supersedesAssessmentId: input.releasedAssessmentId,
        }
      : generatedAssessment;
  const candidateCount = assessment.candidates.length;
  const unknownFindingCount = assessment.candidates.reduce(
    (total, candidate) =>
      total +
      candidate.criterionFindings.filter(
        (finding) => finding.state === "unknown",
      ).length,
    0,
  );
  const sourceFailureCount = assessment.coverage.reduce(
    (total, manifest) => total + manifest.failures.length,
    0,
  );
  const abstentionCount = assessment.candidates.filter((candidate) =>
    candidate.criterionFindings.every((finding) => finding.state === "unknown"),
  ).length;
  const partialSourceCount = assessment.coverage.filter(
    (source) => source.status !== "complete",
  ).length;
  const durationMs = Math.max(0, Date.now() - startedAt);
  const evaluationGap = assessment.candidates.length === 0;
  const schemaDrift =
    input.contractVersion !== TRIAL_CANDIDATE_ASSESSMENT_CONTRACT;
  const status =
    schemaDrift || sourceFailureCount > 0
      ? ("shutdown" as const)
      : partialSourceCount > 0 || evaluationGap
        ? ("warning" as const)
        : ("healthy" as const);
  if (assessment.supersedesAssessmentId) {
    await saveReassessmentVersion(db, {
      previousAssessmentId: assessment.supersedesAssessmentId,
      assessment,
    });
  } else {
    await saveTrialCandidateAssessment(db, assessment);
  }
  if (mode === "shadow") {
    await db
      .insert(trialCandidateShadowRuns)
      .values({
        id: `${assessment.id}:shadow`,
        assessmentId: assessment.id,
        releasedAssessmentId: input.releasedAssessmentId,
        contractVersion: assessment.contractVersion,
        candidateCount,
        unknownFindingCount,
        abstentionCount,
        sourceFailureCount,
        partialSourceCount,
        durationMs,
        schemaDrift,
        evaluationGap,
        incidentCount: status === "shutdown" ? 1 : 0,
        attemptedConsumptionCount: 0,
        status,
        createdAt: new Date(input.createdAt),
      })
      .onConflictDoNothing();
  }
  if (status !== "healthy") {
    await options.notify?.({
      severity: status === "shutdown" ? "critical" : "warning",
      kind: schemaDrift
        ? `trial-${mode}-schema-drift`
        : status === "shutdown"
          ? `trial-${mode}-source-degradation`
          : `trial-${mode}-evaluation-gap`,
      message: `Trial Candidate Assessment ${mode} run requires review`,
      context: {
        assessmentId: assessment.id,
        candidateCount,
        sourceFailureCount,
        partialSourceCount,
        evaluationGap,
        schemaDrift,
      },
    });
  }
  return {
    assessment,
    influenceAllowed: mode === "active",
    releasedAssessmentId:
      mode === "active" ? assessment.id : input.releasedAssessmentId,
    telemetry: {
      candidateCount,
      unknownFindingCount,
      sourceFailureCount,
      contractVersion: assessment.contractVersion,
      abstentionCount,
      partialSourceCount,
      durationMs,
      status,
      schemaDrift,
    },
  };
}

export async function createAndSaveShadowTrialCandidateAssessment(
  db: DrizzleD1Database<typeof schema>,
  input: TrialCandidateAssessmentGenerationInput,
  options: GenerationOptions = {},
): Promise<TrialCandidateAssessmentGenerationResult> {
  const result = await createAndSaveTrialCandidateAssessment(
    db,
    input,
    "shadow",
    options,
  );
  return { ...result, influenceAllowed: false };
}

export async function createAndSaveActiveTrialCandidateAssessment(
  db: DrizzleD1Database<typeof schema>,
  input: TrialCandidateAssessmentGenerationInput,
  options: GenerationOptions = {},
): Promise<
  Omit<TrialCandidateAssessmentGenerationResult, "influenceAllowed"> & {
    influenceAllowed: true;
  }
> {
  const generated = await createAndSaveTrialCandidateAssessment(
    db,
    input,
    "active",
    options,
  );
  return { ...generated, influenceAllowed: true };
}

export async function listShadowTrialCandidateOperations(
  db: DrizzleD1Database<typeof schema>,
  limit = 50,
) {
  return db.query.trialCandidateShadowRuns.findMany({
    orderBy: [desc(trialCandidateShadowRuns.createdAt)],
    limit: Math.max(1, Math.min(100, Math.floor(limit))),
  });
}

export async function recordShadowConsumptionAttempt(
  db: DrizzleD1Database<typeof schema>,
  assessmentId: string,
): Promise<boolean> {
  const shadow = await db.query.trialCandidateShadowRuns.findFirst({
    where: eq(trialCandidateShadowRuns.assessmentId, assessmentId),
  });
  if (!shadow) return false;
  await db
    .update(trialCandidateShadowRuns)
    .set({
      attemptedConsumptionCount: sql`${trialCandidateShadowRuns.attemptedConsumptionCount} + 1`,
      incidentCount: sql`${trialCandidateShadowRuns.incidentCount} + 1`,
      status: "shutdown",
    })
    .where(eq(trialCandidateShadowRuns.id, shadow.id));
  return true;
}
