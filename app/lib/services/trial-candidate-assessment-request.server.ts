import {
  type Env,
  getQueueBinding,
  getR2Binding,
  getRuntimeEnv,
} from "@workers/shared/bindings";
import { dispatchLlmJob } from "@workers/shared/llm-jobs/dispatch";
import { createNewLlmJob } from "@workers/shared/llm-jobs/runtime";
import { and, desc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { sha256Hex } from "~/lib/crypto/hash";
import type * as schema from "~/lib/database/schema";
import {
  llmJobs,
  patientEvidenceReviewEvents,
  trialCandidateAssessments,
  trialCandidateShadowRuns,
  trialCriterionReviewBatchPublications,
  trialRegistrySourceAdmissions,
} from "~/lib/database/schema";
import { parsePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import {
  constructPatientEvidenceManifest,
  createTrialCandidateAssessmentStore,
  listPublishedCriterionReviewEvents,
  type PatientSnapshot,
  resolveTrialCandidateAssessmentStagingVersion,
  reviewedFindingState,
  TRIAL_CANDIDATE_ASSESSMENT_CONTRACT,
  type TrialAssessmentJobInput,
  type TrialCandidateAssessment,
} from "~/lib/trial-candidate-assessment";
import { planClinicalTrialsGovConditionQueries } from "./clinical-trials-gov-candidate-source.server";
import { ensureLatestSnapshot } from "./patient-context.server";
import { resolvePatientWorkspaceAccessForActor } from "./patient-workspace-access.server";
import {
  isCurrentAssessmentOwnerActivationApproved,
  resolveCurrentAssessmentGenerationAccess,
} from "./trial-candidate-assessment-access.server";
import type { GenerationOptions } from "./trial-candidate-assessment-generation.server";
import {
  createAndSaveActiveTrialCandidateAssessment,
  createAndSaveShadowTrialCandidateAssessment,
} from "./trial-candidate-assessment-generation.server";
import { clampTrialAssessmentLimit } from "./trial-matching/constants";

const CURRENT_POLICY_VERSIONS = {
  conflict: "conflict/1",
  ranking: "ranking/1",
  portfolio: "portfolio/1",
  terminology: "source-alias-segmentation/1",
} as const;

async function reviewedModelAssessment(
  db: DrizzleD1Database<typeof schema>,
  assessment: TrialCandidateAssessment | null,
  snapshot: PatientSnapshot,
): Promise<TrialAssessmentJobInput["modelAssessment"] | undefined> {
  if (
    assessment?.contractVersion !== "trial-candidate-assessment/4" ||
    !snapshot.metadata?.manifestDigest
  ) {
    return undefined;
  }
  const events = await listPublishedCriterionReviewEvents(db, {
    patientId: snapshot.patientId,
    assessmentId: assessment.id,
  });
  const latest = new Map(
    events.map((event) => [`${event.candidateId}:${event.criterionId}`, event]),
  );
  const outputsByRegistryVersion: NonNullable<
    TrialAssessmentJobInput["modelAssessment"]
  >["outputsByRegistryVersion"] = {};
  let modelVersion = "reviewed-automatic-findings/1";
  let promptVersion = "eligibility-prompt/1";
  for (const candidate of assessment.candidates) {
    const version = assessment.registryVersions.find(
      (value) => value.id === candidate.registryVersionId,
    );
    if (!version) continue;
    const outputs = candidate.criterionFindings.flatMap((finding) => {
      const event = latest.get(`${candidate.id}:${finding.criterionId}`);
      if (
        !event ||
        event.registryDigest !== version.payloadDigest ||
        event.patientManifestDigest !== snapshot.metadata?.manifestDigest
      ) {
        return [];
      }
      modelVersion = finding.methodVersion;
      promptVersion = finding.promptVersion ?? promptVersion;
      return [
        {
          criterionId: finding.criterionId,
          state:
            event.decision === "correct"
              ? (event.replacementState ?? "unknown")
              : finding.state,
          patientEvidenceRefs: finding.patientEvidenceRefs,
          registryEvidenceRef: finding.registryEvidenceRef,
          rationale: finding.rationale ?? event.reason,
          reviewState: reviewedFindingState(event).reviewState,
        },
      ];
    });
    if (outputs.length > 0) outputsByRegistryVersion[version.id] = outputs;
  }
  return Object.keys(outputsByRegistryVersion).length > 0
    ? { modelVersion, promptVersion, outputsByRegistryVersion }
    : undefined;
}

async function findCurrentAssessmentSourceAdmission(
  db: DrizzleD1Database<typeof schema>,
) {
  return db.query.trialRegistrySourceAdmissions.findFirst({
    where: and(
      eq(trialRegistrySourceAdmissions.source, "ClinicalTrials.gov"),
      eq(trialRegistrySourceAdmissions.enabled, true),
    ),
    orderBy: [desc(trialRegistrySourceAdmissions.updatedAt)],
  });
}

function toAssessmentSnapshot(
  snapshot: Awaited<ReturnType<typeof ensureLatestSnapshot>>,
): PatientSnapshot {
  if (!snapshot) throw new Error("current-trial-assessment-snapshot-required");
  const condition = parsePatientSnapshotMetadata(snapshot.metadata)?.condition;
  if (!condition?.label.trim()) {
    throw new Error("current-trial-assessment-condition-required");
  }
  const createdAt = snapshot.generatedAt.toISOString();
  const provenance =
    condition.source === "diagnosis_entity"
      ? `document:${condition.sourceDocumentId ?? "unknown"}/job:${condition.sourceJobId ?? "unknown"}`
      : "patient-profile:primary-diagnosis";
  return {
    id: snapshot.id,
    patientId: snapshot.patientId,
    createdAt,
    evidence: [
      {
        id: `patient-condition:${snapshot.id}`,
        kind: "disease",
        value: condition.label.trim(),
        verification: "unverified",
        observedAt: createdAt,
        precision: "unknown",
        provenance,
        contradiction: "none",
        permittedUse: "trial-screening",
        evidenceAuthority: "resolved-primary-disease",
      },
    ],
  };
}

export function canRequestCurrentTrialCandidateAssessment(
  actorRole: string,
): boolean {
  return (
    resolveCurrentAssessmentGenerationAccess(actorRole) &&
    isCurrentAssessmentOwnerActivationApproved()
  );
}

export type TrialCandidateAssessmentRuntime = NonNullable<
  GenerationOptions["runtime"]
>;

export type TrialCandidateAssessmentSystemGenerationInput = {
  assessmentId: string;
  patientId: string;
  expectedSnapshotId?: string;
  expectedAdmissionId?: string;
  expectedAdmissionEvidenceDigest?: string;
  assessmentLimit?: number;
  createdAt: Date;
  runtime: TrialCandidateAssessmentRuntime;
};

type SystemGenerationOptions = {
  artifacts?: R2Bucket;
  mode?: "active" | "shadow";
  notify?: GenerationOptions["notify"];
};

export async function generateCurrentTrialCandidateAssessmentForPatient(
  db: DrizzleD1Database<typeof schema>,
  input: TrialCandidateAssessmentSystemGenerationInput,
  options: SystemGenerationOptions = {},
) {
  const admission = await findCurrentAssessmentSourceAdmission(db);
  if (!admission) {
    throw new Error("current-trial-assessment-source-admission-required");
  }
  if (
    (input.expectedAdmissionId && admission.id !== input.expectedAdmissionId) ||
    (input.expectedAdmissionEvidenceDigest &&
      admission.evidenceDigest !== input.expectedAdmissionEvidenceDigest)
  ) {
    throw new Error("current-trial-assessment-source-admission-drift");
  }
  const contextSnapshot = await ensureLatestSnapshot(db, input.patientId);
  if (!contextSnapshot) {
    throw new Error("current-trial-assessment-snapshot-required");
  }
  if (
    input.expectedSnapshotId &&
    contextSnapshot.id !== input.expectedSnapshotId
  ) {
    throw new Error("current-trial-assessment-snapshot-stale");
  }
  const runtime = input.runtime;
  const stagingVersion = resolveTrialCandidateAssessmentStagingVersion({
    environment: runtime.environment,
    v2Flag: runtime.v2Flag,
    v3Flag: runtime.v3Flag,
    v4Flag: runtime.v4Flag,
    v5Flag: runtime.v5Flag,
  });
  if (runtime.environment === "staging" && stagingVersion === 1) {
    throw new Error("trial-candidate-assessment-staging-generation-suspended");
  }
  const manifest =
    stagingVersion >= 3
      ? await constructPatientEvidenceManifest({
          db,
          contextSnapshot,
          policyVersion:
            stagingVersion >= 4
              ? "patient-evidence-manifest/3"
              : "patient-evidence-manifest/2",
        })
      : null;
  const snapshot = manifest?.snapshot ?? toAssessmentSnapshot(contextSnapshot);
  const [released] = await db
    .select({ id: trialCandidateAssessments.id })
    .from(trialCandidateAssessments)
    .leftJoin(
      trialCandidateShadowRuns,
      eq(trialCandidateShadowRuns.assessmentId, trialCandidateAssessments.id),
    )
    .where(
      and(
        eq(trialCandidateAssessments.patientId, input.patientId),
        eq(trialCandidateAssessments.lifecycle, "current"),
        input.assessmentId
          ? ne(trialCandidateAssessments.id, input.assessmentId)
          : undefined,
        isNull(trialCandidateShadowRuns.id),
      ),
    )
    .orderBy(
      desc(trialCandidateAssessments.createdAt),
      sql`trial_candidate_assessments.rowid DESC`,
    )
    .limit(1);
  const releasedAssessment = released
    ? await createTrialCandidateAssessmentStore({
        db,
        artifacts: options.artifacts ?? getR2Binding(),
      }).loadFull({
        assessmentId: released.id,
        patientId: input.patientId,
        enabled: true,
      })
    : null;
  const reviewedAssessment = await reviewedModelAssessment(
    db,
    releasedAssessment,
    snapshot,
  );
  const createdAt = input.createdAt.toISOString();
  const diagnosis = snapshot.evidence.find(
    (fact) =>
      (fact.id.startsWith("patient-condition:") ||
        fact.id.startsWith("selected-disease:")) &&
      /^(?:disease|diagnosis|cancer|subtype)$/iu.test(fact.kind) &&
      fact.contradiction === "none" &&
      fact.permittedUse === "trial-screening" &&
      fact.value.trim(),
  );
  if (!diagnosis)
    throw new Error("current-trial-assessment-condition-required");
  const conditionQueries = planClinicalTrialsGovConditionQueries(
    diagnosis.value,
  );
  const saveAssessment =
    options.mode === "shadow"
      ? createAndSaveShadowTrialCandidateAssessment
      : createAndSaveActiveTrialCandidateAssessment;
  return saveAssessment(
    db,
    {
      assessmentId: input.assessmentId,
      releasedAssessmentId: released?.id ?? "",
      assessmentLimit: input.assessmentLimit,
      createdAt,
      contractVersion: TRIAL_CANDIDATE_ASSESSMENT_CONTRACT,
      policyVersions: CURRENT_POLICY_VERSIONS,
      snapshot,
      ...(reviewedAssessment ? { modelAssessment: reviewedAssessment } : {}),
      sources: [
        {
          source: "ClinicalTrials.gov",
          admissionId: admission.id,
          discoveryPlan: {
            ...conditionQueries,
            maxPagesPerLane: 3,
            pageSize: 25,
            maxRetries: 2,
          },
        },
      ],
    },
    {
      artifacts: options.artifacts,
      runtime,
      notify: options.notify,
      ...(manifest
        ? { sourceDriftGuard: manifest.assertSourcesUnchanged }
        : {}),
    },
  );
}

export async function requestCurrentTrialCandidateAssessment(
  db: DrizzleD1Database<typeof schema>,
  input: { patientId: string; actorRole: string; assessmentLimit?: number },
) {
  if (!canRequestCurrentTrialCandidateAssessment(input.actorRole)) {
    throw new Error("current-trial-assessment-generation-denied");
  }
  const runtimeEnv = getRuntimeEnv() as Env &
    Record<string, string | undefined>;
  return generateCurrentTrialCandidateAssessmentForPatient(db, {
    assessmentId: crypto.randomUUID(),
    assessmentLimit: input.assessmentLimit,
    patientId: input.patientId,
    createdAt: new Date(),
    runtime: {
      environment: runtimeEnv.ENVIRONMENT,
      v2Flag: runtimeEnv.TRIAL_CANDIDATE_ASSESSMENT_V2_STAGING,
      v3Flag: runtimeEnv.TRIAL_CANDIDATE_ASSESSMENT_V3_STAGING,
      v4Flag: runtimeEnv.TRIAL_CANDIDATE_ASSESSMENT_V4_STAGING,
      v5Flag: runtimeEnv.TRIAL_CANDIDATE_ASSESSMENT_V5_STAGING,
    },
  });
}

export type ScheduledTrialCandidateAssessment = {
  assessmentId: string;
  jobId: string;
  status: "queued" | "processing" | "completed";
  cached: boolean;
};

export async function scheduleCurrentTrialCandidateAssessment(
  db: DrizzleD1Database<typeof schema>,
  input: {
    patientId: string;
    actorId: string;
    actorRole: string;
    expectedSnapshotId?: string;
    assessmentLimit?: number;
  },
): Promise<ScheduledTrialCandidateAssessment> {
  const access = await resolvePatientWorkspaceAccessForActor(
    input.actorId,
    input.patientId,
  );
  if (
    !access.capabilities["review.resolve"] ||
    !isCurrentAssessmentOwnerActivationApproved()
  ) {
    throw new Error("current-trial-assessment-generation-denied");
  }
  const runtimeEnv = getRuntimeEnv() as Env &
    Record<string, string | undefined>;
  if (runtimeEnv.TRIAL_CANDIDATE_ASSESSMENT_ASYNC_V1 !== "true") {
    throw new Error("current-trial-assessment-async-disabled");
  }
  const queue = getQueueBinding(runtimeEnv, "trialMatching");
  if (!queue) throw new Error("current-trial-assessment-queue-required");

  const admission = await findCurrentAssessmentSourceAdmission(db);
  if (!admission) {
    throw new Error("current-trial-assessment-source-admission-required");
  }
  const snapshot = await ensureLatestSnapshot(db, input.patientId);
  if (!snapshot) {
    throw new Error("current-trial-assessment-snapshot-required");
  }
  if (input.expectedSnapshotId && snapshot.id !== input.expectedSnapshotId) {
    throw new Error("current-trial-assessment-snapshot-stale");
  }

  const [evidenceReviews, criterionPublications] = await Promise.all([
    db
      .select({ id: patientEvidenceReviewEvents.id })
      .from(patientEvidenceReviewEvents)
      .where(eq(patientEvidenceReviewEvents.patientId, input.patientId))
      .orderBy(patientEvidenceReviewEvents.id),
    db
      .select({
        id: trialCriterionReviewBatchPublications.id,
        digest: trialCriterionReviewBatchPublications.eventDigest,
      })
      .from(trialCriterionReviewBatchPublications)
      .where(
        eq(trialCriterionReviewBatchPublications.patientId, input.patientId),
      )
      .orderBy(trialCriterionReviewBatchPublications.id),
  ]);
  const assessmentLimit = clampTrialAssessmentLimit(input.assessmentLimit);
  const requestKey = await sha256Hex(
    JSON.stringify({
      patientId: input.patientId,
      snapshotId: snapshot.id,
      snapshotHash: snapshot.inputHash,
      contractVersion: TRIAL_CANDIDATE_ASSESSMENT_CONTRACT,
      policyVersions: CURRENT_POLICY_VERSIONS,
      admissionId: admission.id,
      admissionEvidenceDigest: admission.evidenceDigest,
      registryPolicy: "active-coverage/4",
      assessmentLimit,
      runtime: [
        runtimeEnv.ENVIRONMENT,
        runtimeEnv.TRIAL_CANDIDATE_ASSESSMENT_V2_STAGING,
        runtimeEnv.TRIAL_CANDIDATE_ASSESSMENT_V3_STAGING,
        runtimeEnv.TRIAL_CANDIDATE_ASSESSMENT_V4_STAGING,
        runtimeEnv.TRIAL_CANDIDATE_ASSESSMENT_V5_STAGING,
      ],
      evidenceReviews,
      criterionPublications,
    }),
  );
  const reusable = await db.query.llmJobs.findFirst({
    columns: { id: true, status: true },
    where: and(
      eq(llmJobs.worker, "trial-matcher"),
      eq(llmJobs.jobType, "trial-candidate-assessment"),
      eq(llmJobs.patientId, input.patientId),
      eq(llmJobs.requestKey, requestKey),
      inArray(llmJobs.status, ["queued", "processing", "completed"]),
    ),
    orderBy: (table, { desc: orderDesc }) => [orderDesc(table.createdAt)],
  });
  // A completed queue receipt is reusable only while its source
  // coverage is fresh and the immutable publication has no successor.
  const completed =
    reusable?.status === "completed"
      ? await createTrialCandidateAssessmentStore({
          db,
          artifacts: getR2Binding(),
        }).loadFull({
          assessmentId: reusable.id,
          patientId: input.patientId,
          enabled: true,
        })
      : null;
  if (
    reusable &&
    (reusable.status !== "completed" ||
      (completed?.lifecycle === "current" &&
        completed.snapshotId === snapshot.id &&
        completed.coverage.length > 0 &&
        completed.coverage.every(
          (source) =>
            source.status === "complete" &&
            source.pagesFetched > 0 &&
            Date.parse(source.startedAt) <= Date.now() &&
            Date.now() - Date.parse(source.startedAt) < 15 * 60_000,
        )))
  ) {
    return {
      assessmentId: reusable.id,
      jobId: reusable.id,
      status: reusable.status as "queued" | "processing" | "completed",
      cached: true,
    };
  }

  const replaced = await db.query.llmJobs.findFirst({
    columns: { id: true },
    where: and(
      eq(llmJobs.worker, "trial-matcher"),
      eq(llmJobs.jobType, "trial-candidate-assessment"),
      eq(llmJobs.patientId, input.patientId),
      eq(llmJobs.requestKey, requestKey),
      eq(llmJobs.status, "failed"),
    ),
    orderBy: (table, { desc: orderDesc }) => [orderDesc(table.createdAt)],
  });

  const jobId = crypto.randomUUID();
  const traceId = crypto.randomUUID();
  const now = new Date();
  try {
    await createNewLlmJob(db, {
      id: jobId,
      worker: "trial-matcher",
      jobType: "trial-candidate-assessment",
      patientId: input.patientId,
      requestedBy: input.actorId,
      requestKey,
      idempotencyKey: `trial-candidate-assessment-attempt:${jobId}`,
      traceId,
      payload: {
        patientId: input.patientId,
        expectedSnapshotId: snapshot.id,
        expectedSnapshotHash: snapshot.inputHash,
        assessmentLimit,
        admissionId: admission.id,
        admissionEvidenceDigest: admission.evidenceDigest,
        replacesJobId: replaced?.id ?? null,
        runtime: {
          environment: runtimeEnv.ENVIRONMENT,
          v2Flag: runtimeEnv.TRIAL_CANDIDATE_ASSESSMENT_V2_STAGING,
          v3Flag: runtimeEnv.TRIAL_CANDIDATE_ASSESSMENT_V3_STAGING,
          v4Flag: runtimeEnv.TRIAL_CANDIDATE_ASSESSMENT_V4_STAGING,
          v5Flag: runtimeEnv.TRIAL_CANDIDATE_ASSESSMENT_V5_STAGING,
        },
      },
      availableAt: now,
      queuedAt: now,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("llm_jobs_active_request_key_unique")) {
      const winner = await db.query.llmJobs.findFirst({
        columns: { id: true, status: true },
        where: and(
          eq(llmJobs.worker, "trial-matcher"),
          eq(llmJobs.jobType, "trial-candidate-assessment"),
          eq(llmJobs.patientId, input.patientId),
          eq(llmJobs.requestKey, requestKey),
          inArray(llmJobs.status, ["queued", "processing"]),
        ),
      });
      if (winner) {
        return {
          assessmentId: winner.id,
          jobId: winner.id,
          status: winner.status as "queued" | "processing",
          cached: true,
        };
      }
    }
    throw error;
  }
  await dispatchLlmJob(db, queue, { jobId, worker: "trial-matcher" });
  return { assessmentId: jobId, jobId, status: "queued", cached: false };
}
