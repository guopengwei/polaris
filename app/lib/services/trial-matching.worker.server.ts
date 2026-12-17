import { requireSnapshotLineage } from "@workers/shared/analysis-lineage";
import { dispatchLlmJob } from "@workers/shared/llm-jobs/dispatch";
import { isLlmJobRuntimeV2TrialMatcherEnabled } from "@workers/shared/llm-jobs/flags";
import {
  createNewLlmJob,
  ensureClaimableLlmJob,
} from "@workers/shared/llm-jobs/runtime";
import { refundUnadmittedTrialPayment } from "@workers/shared/payment";
import {
  createSingleTrialAssessmentQueueMessage,
  createTrialMatchingQueueMessage,
  enqueueTrialMatchingMessage,
} from "@workers/shared/queues";
import {
  completedTrialPublication,
  loadTrialReassessmentSource,
} from "@workers/shared/trial-publication";
import { and, count, desc, eq, inArray, sql } from "drizzle-orm";
import { analysisReportManifestV2Schema } from "~/lib/analysis-report/manifest";
import { buildVersionedAnalysisKey } from "~/lib/analysis-report/prompt-contract";
import {
  type AnalysisReportCompatibility,
  getRequestedAnalysisReportVersions,
  resolveAnalysisReportCompatibility,
} from "~/lib/analysis-report/versioning";
import { db } from "~/lib/database/db.server";
import {
  clinicalTrialMatches,
  llmJobs,
  patientContextSnapshots,
  trialMatchingJobs,
  trialSearchPdfs,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type { LanguageCode } from "~/lib/i18n/types";
import { safeParseJson } from "~/lib/json";
import { updatePatientContextSnapshot } from "~/lib/services/patient-context.server";
import { clampTrialAssessmentLimit } from "~/lib/services/trial-matching/constants";
import {
  PaymentRequiredError,
  processJobPayment,
  refundPaymentRecord,
} from "./payment-gate.server";
import {
  admitCanonicalTrialMatchingJob,
  digestTrialMatchingRequestDependencies,
  dispatchAcceptedTrialMatchingJob,
  hasCanonicalTrialMatchingReceipt,
} from "./trial-matching/admission.server";
import { trialSearchCondition } from "./trial-matching/condition";

type TrialMatchingJobRecord = typeof trialMatchingJobs.$inferSelect;
type SnapshotRecord = typeof patientContextSnapshots.$inferSelect;
const ACTIVE_TRIAL_JOB_STATUSES = ["pending", "queued", "processing"] as const;
const ACTIVE_CANONICAL_JOB_STATUSES = ["queued", "processing"] as const;
const SINGLE_TRIAL_ASSESSMENT_JOB_TYPE = "single-trial-assessment";

type TrialMatchingPaymentMode = "charge" | "reserved";

type TrialMatchingSearchOverrides = {
  condition?: string;
  biomarkers?: string[];
  mutationKeywords?: string[];
  keywords?: string[];
  negativeKeywords?: string[];
  cancerSubtype?: string;
  treatmentStatus?: string;
  location?: string;
  therapyFocus?: "targeted" | "immunotherapy" | "cell" | "any";
};

export type TrialMatchingJobSummary = {
  id: string;
  status: TrialMatchingJobRecord["status"];
  trialSearchPdfKey: string | null;
  traceId: string | null;
  snapshotId: string | null;
  contextHash: string;
  assessmentLimit: number;
  matchCount: number;
  liveMatchCount: number;
  lastError: string | null;
  queuedAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  updatedAt: string | null;
  createdAt: string | null;
  attempt: number;
  promptVersion: number;
  schemaVersion: number;
  compatibility: AnalysisReportCompatibility;
  upgradeEligible: boolean;
  reportManifest?: Record<string, unknown> | null;
};

type EnvWithTrialMatchingQueue = Env & {
  TRIAL_MATCHING_QUEUE?: Queue;
};

function isTrialMatcherRuntimeV2Enabled(env: EnvWithTrialMatchingQueue) {
  return isLlmJobRuntimeV2TrialMatcherEnabled(
    env as { readonly LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string | boolean },
  );
}

export async function getLatestTrialMatchingJob(
  patientId: string,
  selectedId?: string,
): Promise<TrialMatchingJobSummary | null> {
  const job = await db.query.trialMatchingJobs.findFirst({
    where: and(
      eq(trialMatchingJobs.patientId, patientId),
      selectedId ? eq(trialMatchingJobs.id, selectedId) : undefined,
    ),
    orderBy: (table, { desc: orderDesc }) => [
      orderDesc(table.createdAt),
      sql`rowid DESC`,
    ],
  });

  if (!job) {
    return null;
  }

  const trialSearchPdf = await db.query.trialSearchPdfs.findFirst({
    where: and(
      eq(trialSearchPdfs.id, job.id),
      eq(trialSearchPdfs.patientId, patientId),
    ),
  });
  const runtimeJob = await db.query.llmJobs.findFirst({
    where: and(
      eq(llmJobs.id, job.id),
      eq(llmJobs.worker, "trial-matcher"),
      eq(llmJobs.jobType, "trial-matching"),
    ),
  });

  // The worker updates matchCount incrementally per assess batch.
  // Use the job column directly instead of counting rows — row count
  // inflates to 100% immediately after provisional matches are written.
  return {
    ...mapJobRecord(job, job.matchCount, trialSearchPdf?.pdfKey ?? null),
    attempt: runtimeJob?.attempt ?? 0,
  };
}

/**
 * Returns the immutable result set currently safe to publish. Active and
 * failed reruns are deliberately excluded so readers retain the last valid
 * completed publication until the worker commits a newer terminal success.
 */
export async function getLatestCompletedTrialMatchingJob(
  patientId: string,
  selectedId?: string,
): Promise<TrialMatchingJobSummary | null> {
  const job = await completedTrialPublication(db, patientId, selectedId);
  return job ? mapJobRecord(job, job.matchCount) : null;
}

export type TrialMatchingJobResult = {
  cached?: boolean;
  jobId: string;
  paymentRecordId: string | null;
};

export async function triggerTrialMatchingJob(
  env: EnvWithTrialMatchingQueue,
  input: {
    patientId: string;
    requestedBy: string;
    userRole: string;
    jobId?: string;
    paymentMode?: TrialMatchingPaymentMode;
    assessmentLimit?: number;
    language?: string;
    searchOverrides?: TrialMatchingSearchOverrides;
    strictLocation?: boolean;
    snapshotId?: string;
    snapshotHash?: string;
    force?: boolean;
  },
): Promise<TrialMatchingJobResult> {
  const runtimeV2Enabled = isTrialMatcherRuntimeV2Enabled(env);
  const versions = getRequestedAnalysisReportVersions(env, "trial_matcher");
  const suppliedJobId = normalizeSuppliedTrialMatchingJobId(input.jobId);
  const paymentMode = input.paymentMode ?? "charge";
  const resolvedUiLanguage: LanguageCode = isLanguageCode(input.language)
    ? input.language
    : DEFAULT_LANGUAGE;
  const uiCopy = getMergedDictionary(resolvedUiLanguage);
  const actionsT = uiCopy.dashboard.trials.actions;

  const queue = env.TRIAL_MATCHING_QUEUE;
  if (!queue) {
    throw new Error("TRIAL_MATCHING_QUEUE binding is not configured");
  }

  const limit = clampTrialAssessmentLimit(input.assessmentLimit);
  const snapshot = await resolveSnapshot(
    input.patientId,
    input.snapshotId,
    input.snapshotHash,
  );
  if (
    !snapshot ||
    !trialSearchCondition(snapshot.metadata, input.searchOverrides?.condition)
  ) {
    throw new Error(actionsT.insufficientData);
  }

  const now = new Date();
  const jobId = suppliedJobId ?? crypto.randomUUID();
  const traceId = crypto.randomUUID();
  const requestDependencyHash = await digestTrialMatchingRequestDependencies({
    assessmentLimit: limit,
    patientId: input.patientId,
    snapshotId: snapshot.id,
    registryPolicy: "scoped-recruitment/4",
    searchOverrides: input.searchOverrides ?? null,
    strictLocation: input.strictLocation === true,
  });
  const requestKey = buildVersionedAnalysisKey({
    engine: "trial_matcher",
    ...versions,
    inputHash: snapshot.inputHash,
    language: resolvedUiLanguage,
    audience: input.userRole === "patient" ? "patient" : "support",
    dependencyKey: requestDependencyHash,
  });
  // An incompatible active run must not masquerade as this search. The
  // per-patient/version uniqueness constraint prevents starting it in parallel.
  const active = await findActiveTrialMatchingJob(input.patientId, versions);
  if (active) {
    if (
      !sameGeneration(active, requestKey) ||
      (suppliedJobId && active.id !== suppliedJobId) ||
      (!suppliedJobId && input.force)
    )
      throw new Error(actionsT.startMatchingError);
    if (runtimeV2Enabled && !suppliedJobId) {
      if (!(await hasCanonicalTrialMatchingReceipt(active)))
        throw new Error(actionsT.startMatchingError);
      await dispatchAcceptedTrialMatchingJob(queue, active.id);
    } else if (suppliedJobId)
      await enqueueTrialMatchingJobForRecord(env, active, {
        language: resolvedUiLanguage,
        searchOverrides: input.searchOverrides,
        strictLocation: input.strictLocation,
      });
    return { jobId: active.id, paymentRecordId: null };
  }
  if (
    runtimeV2Enabled &&
    (await findActiveCanonicalTrialMatchingJob(input.patientId, versions))
  )
    throw new Error(actionsT.startMatchingError);

  let generationKey = requestKey;
  if (!suppliedJobId && !input.force) {
    const cached = await findCachedCompletedJob(
      input.patientId,
      snapshot.inputHash,
      generationKey,
      resolvedUiLanguage,
      limit,
      versions,
    );
    if (cached)
      return { jobId: cached.id, paymentRecordId: null, cached: true };
  }
  const existingGeneration = await db.query.trialMatchingJobs.findFirst({
    where: eq(trialMatchingJobs.generationKey, generationKey),
    columns: { id: true },
  });
  if (existingGeneration) {
    generationKey = `${generationKey}:retry-${jobId}`;
  }
  let paymentRecordId: string | null = null;
  let refundOnFailure = true;

  const analysisLineage = runtimeV2Enabled
    ? requireSnapshotLineage(input.patientId, snapshot)
    : undefined;
  try {
    if (paymentMode === "charge") {
      // Payment gate: Check and process payment before creating job
      const paymentResult = await processJobPayment(
        input.requestedBy,
        input.userRole,
        jobId,
        "trial_matcher",
        undefined,
        runtimeV2Enabled ? "recovery" : undefined,
      );

      if (!paymentResult.canProceed) {
        throw new PaymentRequiredError(
          paymentResult.reason,
          paymentResult.creditBalance,
          paymentResult.freeTrialRemaining,
        );
      }

      paymentRecordId = paymentResult.paymentRecordId;
    }

    if (runtimeV2Enabled) {
      const owner = {
        id: jobId,
        patientId: input.patientId,
        requestedBy: input.requestedBy,
        snapshotId: snapshot.id,
        contextHash: snapshot.inputHash,
        promptVersion: versions.promptVersion,
        schemaVersion: versions.schemaVersion,
        generationKey,
      };
      try {
        await admitCanonicalTrialMatchingJob({
          owner: {
            ...owner,
            traceId,
            assessmentLimit: limit,
            language: resolvedUiLanguage,
          },
          analysisLineage,
          snapshotGeneratedAt: snapshot.generatedAt,
          searchOverrides: input.searchOverrides,
          strictLocation: input.strictLocation,
          paymentMode,
          now,
        });
        refundOnFailure = false;
      } catch (error) {
        // A lost write acknowledgement can still leave a runnable receipt.
        // On a failed read, absence is unproven; let reconciliation handle
        // the reservation rather than refunding work that may already run.
        refundOnFailure = false;
        const accepted = await hasCanonicalTrialMatchingReceipt(owner);
        if (!accepted) {
          refundOnFailure = true;
          const activeConflict =
            !input.force && !suppliedJobId
              ? await findActiveTrialMatchingJob(input.patientId, versions)
              : null;
          if (
            activeConflict &&
            sameGeneration(activeConflict, requestKey) &&
            (await hasCanonicalTrialMatchingReceipt(activeConflict))
          ) {
            if (paymentRecordId) {
              await refundUnadmittedTrialPayment(
                db,
                paymentRecordId,
                "trial_matching_duplicate_active_job",
              );
            }
            await dispatchAcceptedTrialMatchingJob(queue, activeConflict.id);
            return { jobId: activeConflict.id, paymentRecordId: null };
          }
          throw error;
        }
      }
      await dispatchAcceptedTrialMatchingJob(queue, jobId);
      return { jobId, paymentRecordId };
    }

    try {
      await db.insert(trialMatchingJobs).values({
        id: jobId,
        patientId: input.patientId,
        requestedBy: input.requestedBy,
        snapshotId: snapshot.id,
        contextHash: snapshot.inputHash,
        language: resolvedUiLanguage,
        promptVersion: versions.promptVersion,
        schemaVersion: versions.schemaVersion,
        generationKey,
        assessmentLimit: limit,
        matchCount: 0,
        status: "queued",
        queuedAt: now,
        traceId,
        createdAt: now,
        updatedAt: now,
      });
    } catch (error) {
      if (paymentRecordId && isActiveJobUniqueConstraintError(error)) {
        const activeConflict = await findActiveTrialMatchingJob(
          input.patientId,
          versions,
        );
        if (
          activeConflict &&
          sameGeneration(activeConflict, requestKey) &&
          !input.force &&
          !suppliedJobId
        ) {
          await refundPaymentRecord(
            paymentRecordId,
            "trial_matching_duplicate_active_job",
          );
          return { jobId: activeConflict.id, paymentRecordId: null };
        }
      }
      if (suppliedJobId && isTrialMatchingJobIdConflictError(error)) {
        const activeConflict = await findActiveTrialMatchingJobById(
          suppliedJobId,
          input.patientId,
          versions,
        );
        if (activeConflict && sameGeneration(activeConflict, requestKey)) {
          if (paymentRecordId) {
            await refundPaymentRecord(
              paymentRecordId,
              "trial_matching_duplicate_active_job",
            );
          }
          await enqueueTrialMatchingJobForRecord(env, activeConflict, {
            language: resolvedUiLanguage,
            searchOverrides: input.searchOverrides,
            strictLocation: input.strictLocation,
          });
          return { jobId: activeConflict.id, paymentRecordId: null };
        }
      }
      throw error;
    }

    const legacyMessage = createTrialMatchingQueueMessage({
      jobId,
      patientId: input.patientId,
      requestedBy: input.requestedBy,
      snapshotId: snapshot.id ?? undefined,
      contextHash: snapshot.inputHash,
      assessmentLimit: limit,
      language: resolvedUiLanguage,
      traceId,
      ...versions,
      metadata: {
        phase: "search",
        assessmentLimit: limit,
        snapshotGeneratedAt: snapshot.generatedAt,
        searchOverrides: input.searchOverrides,
        strictLocation: input.strictLocation,
      },
    });
    await enqueueTrialMatchingMessage(queue, legacyMessage);

    return { jobId, paymentRecordId };
  } catch (error) {
    if (refundOnFailure && paymentMode === "charge" && paymentRecordId) {
      if (runtimeV2Enabled) {
        await refundUnadmittedTrialPayment(
          db,
          paymentRecordId,
          "trial_matching_error",
        );
      } else {
        await refundPaymentRecord(paymentRecordId, "trial_matching_error");
      }
    }
    throw error;
  }
}

export async function triggerSingleTrialAssessment(
  env: EnvWithTrialMatchingQueue,
  input: {
    patientId: string;
    trialId: string;
    nctId: string;
    requestedBy: string;
    userRole: string;
    language?: string;
  },
): Promise<TrialMatchingJobResult> {
  const resolvedUiLanguage: LanguageCode = isLanguageCode(input.language)
    ? input.language
    : DEFAULT_LANGUAGE;
  const uiCopy = getMergedDictionary(resolvedUiLanguage);
  const versions = getRequestedAnalysisReportVersions(env, "trial_matcher");
  const actionsT = uiCopy.dashboard.trials.actions;

  const queue = env.TRIAL_MATCHING_QUEUE;
  if (!queue) {
    throw new Error("TRIAL_MATCHING_QUEUE binding is not configured");
  }

  const snapshot = await resolveSnapshot(input.patientId);
  if (!snapshot) throw new Error(actionsT.insufficientData);
  const source = await loadTrialReassessmentSource(db, {
    ...input,
    ...versions,
    language: resolvedUiLanguage,
    contextHash: snapshot.inputHash,
    snapshotId: snapshot.id,
  });
  if (!source) throw new Error(actionsT.trialNotFound);
  const validatedNctId = source.match.nctId;
  const idempotencyKey = buildSingleTrialAssessmentIdempotencyKey({
    patientId: input.patientId,
    trialId: input.trialId,
    contextHash: snapshot.inputHash,
  });
  const activeSingleAssessment =
    await findActiveSingleTrialAssessmentJob(idempotencyKey);
  if (activeSingleAssessment) {
    return { jobId: activeSingleAssessment.id, paymentRecordId: null };
  }

  const jobId = crypto.randomUUID();
  const traceId = crypto.randomUUID();
  let paymentRecordId: string | null = null;
  let canonicalJobCreated = false;

  try {
    // Payment gate: Check and process payment before creating job
    const paymentResult = await processJobPayment(
      input.requestedBy,
      input.userRole,
      jobId,
      "trial_matcher",
    );

    if (!paymentResult.canProceed) {
      throw new PaymentRequiredError(
        paymentResult.reason,
        paymentResult.creditBalance,
        paymentResult.freeTrialRemaining,
      );
    }
    paymentRecordId = paymentResult.paymentRecordId;

    const message = createSingleTrialAssessmentQueueMessage({
      jobId,
      patientId: input.patientId,
      trialId: input.trialId,
      nctId: validatedNctId,
      requestedBy: input.requestedBy,
      contextHash: snapshot.inputHash,
      snapshotId: snapshot.id ?? undefined,
      language: resolvedUiLanguage,
      traceId,
      ...versions,
      metadata: {
        snapshotGeneratedAt: snapshot.generatedAt,
      },
    });

    try {
      await createNewLlmJob(db, {
        id: jobId,
        worker: "trial-matcher",
        jobType: SINGLE_TRIAL_ASSESSMENT_JOB_TYPE,
        patientId: input.patientId,
        requestedBy: input.requestedBy,
        priority: "interactive",
        traceId,
        idempotencyKey,
        ...versions,
        payload: message,
        availableAt: new Date(),
        queuedAt: new Date(),
      });
      canonicalJobCreated = true;
    } catch (error) {
      if (paymentRecordId && isLlmJobIdempotencyConstraintError(error)) {
        const activeConflict =
          await findActiveSingleTrialAssessmentJob(idempotencyKey);
        if (activeConflict) {
          await refundPaymentRecord(
            paymentRecordId,
            "trial_assessment_duplicate_active_job",
          );
          return { jobId: activeConflict.id, paymentRecordId: null };
        }
      }
      throw error;
    }

    await dispatchLlmJob(db, queue, { jobId, worker: "trial-matcher" });

    return { jobId, paymentRecordId };
  } catch (error) {
    if (paymentRecordId) {
      await refundPaymentRecord(paymentRecordId, "trial_assessment_error");
    }
    if (canonicalJobCreated) {
      await markSingleTrialAssessmentJobFailed(
        jobId,
        error instanceof Error ? error.message : String(error),
      );
    }
    throw error;
  }
}

async function resolveSnapshot(
  patientId: string,
  snapshotId?: string,
  snapshotHash?: string,
): Promise<SnapshotRecord | null> {
  if (snapshotId && snapshotHash) {
    const pinned = await db.query.patientContextSnapshots.findFirst({
      where: and(
        eq(patientContextSnapshots.id, snapshotId),
        eq(patientContextSnapshots.patientId, patientId),
        eq(patientContextSnapshots.inputHash, snapshotHash),
      ),
    });
    return pinned ?? null;
  }
  const { hash } = await updatePatientContextSnapshot(db, patientId);

  if (!hash) {
    return null;
  }

  const snapshot = await db.query.patientContextSnapshots.findFirst({
    where: and(
      eq(patientContextSnapshots.patientId, patientId),
      eq(patientContextSnapshots.inputHash, hash),
    ),
    orderBy: (table, { desc: orderDesc }) => [orderDesc(table.generatedAt)],
  });

  return snapshot ?? null;
}

async function findActiveTrialMatchingJob(
  patientId: string,
  versions: { promptVersion: number; schemaVersion: number },
): Promise<TrialMatchingJobRecord | null> {
  const job = await db.query.trialMatchingJobs.findFirst({
    where: and(
      eq(trialMatchingJobs.patientId, patientId),
      eq(trialMatchingJobs.promptVersion, versions.promptVersion),
      eq(trialMatchingJobs.schemaVersion, versions.schemaVersion),
      inArray(trialMatchingJobs.status, Array.from(ACTIVE_TRIAL_JOB_STATUSES)),
    ),
    orderBy: (table, { desc: orderDesc }) => [
      orderDesc(table.createdAt),
      orderDesc(table.updatedAt),
    ],
  });
  return job ?? null;
}

function normalizeSuppliedTrialMatchingJobId(
  jobId: string | undefined,
): string | undefined {
  const normalized = jobId?.trim();
  return normalized ? normalized : undefined;
}

async function findActiveTrialMatchingJobById(
  jobId: string,
  patientId: string,
  versions: { promptVersion: number; schemaVersion: number },
): Promise<TrialMatchingJobRecord | null> {
  const job = await db.query.trialMatchingJobs.findFirst({
    where: and(
      eq(trialMatchingJobs.id, jobId),
      eq(trialMatchingJobs.patientId, patientId),
      eq(trialMatchingJobs.promptVersion, versions.promptVersion),
      eq(trialMatchingJobs.schemaVersion, versions.schemaVersion),
      inArray(trialMatchingJobs.status, Array.from(ACTIVE_TRIAL_JOB_STATUSES)),
    ),
  });
  return job ?? null;
}

async function enqueueTrialMatchingJobForRecord(
  env: EnvWithTrialMatchingQueue,
  job: TrialMatchingJobRecord,
  input: {
    language?: string;
    searchOverrides?: TrialMatchingSearchOverrides;
    strictLocation?: boolean;
  },
): Promise<void> {
  const queue = env.TRIAL_MATCHING_QUEUE;
  if (!queue) {
    throw new Error("TRIAL_MATCHING_QUEUE binding is not configured");
  }

  if (isTrialMatcherRuntimeV2Enabled(env)) {
    const ensured = await ensureClaimableLlmJob(db, {
      id: job.id,
      worker: "trial-matcher",
      jobType: "trial-matching",
      patientId: job.patientId,
      requestedBy: job.requestedBy,
      phase: "search",
      priority: "interactive",
      maxAttempts: 3,
      promptVersion: job.promptVersion,
      schemaVersion: job.schemaVersion,
      payload: {
        patientId: job.patientId,
        requestedBy: job.requestedBy,
        snapshotId: job.snapshotId ?? undefined,
        contextHash: job.contextHash,
        assessmentLimit: job.assessmentLimit,
        language: input.language,
        metadata: {
          phase: "search",
          assessmentLimit: job.assessmentLimit,
          searchOverrides: input.searchOverrides,
          strictLocation: input.strictLocation,
        },
      },
      availableAt: new Date(),
      queuedAt: new Date(),
      legacyTable: "trial_matching_jobs",
      legacyJobId: job.id,
    });
    if (!ensured.shouldEnqueue) {
      return;
    }

    await dispatchLlmJob(db, queue, {
      jobId: job.id,
      worker: "trial-matcher",
    });
    return;
  }

  await enqueueTrialMatchingMessage(
    queue,
    createTrialMatchingQueueMessage({
      jobId: job.id,
      patientId: job.patientId,
      requestedBy: job.requestedBy,
      snapshotId: job.snapshotId ?? undefined,
      contextHash: job.contextHash,
      assessmentLimit: job.assessmentLimit,
      promptVersion: job.promptVersion,
      schemaVersion: job.schemaVersion,
      language: input.language,
      traceId: job.traceId ?? undefined,
      metadata: {
        phase: "search",
        assessmentLimit: job.assessmentLimit,
        searchOverrides: input.searchOverrides,
        strictLocation: input.strictLocation,
      },
    }),
  );
}

async function findActiveCanonicalTrialMatchingJob(
  patientId: string,
  versions: { promptVersion: number; schemaVersion: number },
): Promise<{ id: string } | null> {
  const [job] = await db
    .select({
      id: llmJobs.id,
    })
    .from(llmJobs)
    .where(
      and(
        eq(llmJobs.worker, "trial-matcher"),
        eq(llmJobs.jobType, "trial-matching"),
        eq(llmJobs.patientId, patientId),
        eq(llmJobs.promptVersion, versions.promptVersion),
        eq(llmJobs.schemaVersion, versions.schemaVersion),
        inArray(llmJobs.status, ACTIVE_CANONICAL_JOB_STATUSES),
      ),
    )
    .orderBy(desc(llmJobs.createdAt), desc(llmJobs.updatedAt))
    .limit(1);
  return job ?? null;
}

async function findActiveSingleTrialAssessmentJob(
  idempotencyKey: string,
): Promise<{ id: string } | null> {
  const [job] = await db
    .select({ id: llmJobs.id })
    .from(llmJobs)
    .where(
      and(
        eq(llmJobs.worker, "trial-matcher"),
        eq(llmJobs.jobType, SINGLE_TRIAL_ASSESSMENT_JOB_TYPE),
        eq(llmJobs.idempotencyKey, idempotencyKey),
        inArray(llmJobs.status, ACTIVE_CANONICAL_JOB_STATUSES),
      ),
    )
    .orderBy(desc(llmJobs.createdAt), desc(llmJobs.updatedAt))
    .limit(1);
  return job ?? null;
}

function sameGeneration(job: TrialMatchingJobRecord, key: string): boolean {
  return (
    job.generationKey === key || job.generationKey === `${key}:retry-${job.id}`
  );
}

/** Reuse only an exact, published run. Starting time bounds source age
 * conservatively even when assessment takes longer than the cache window. */
async function findCachedCompletedJob(
  patientId: string,
  contextHash: string,
  generationKey: string,
  language: string,
  assessmentLimit: number,
  versions: { promptVersion: number; schemaVersion: number },
): Promise<TrialMatchingJobRecord | null> {
  const job = await db.query.trialMatchingJobs.findFirst({
    where: and(
      eq(trialMatchingJobs.patientId, patientId),
      eq(trialMatchingJobs.contextHash, contextHash),
      eq(trialMatchingJobs.language, language),
      eq(trialMatchingJobs.status, "completed"),
      ...(versions
        ? [
            eq(trialMatchingJobs.promptVersion, versions.promptVersion),
            eq(trialMatchingJobs.schemaVersion, versions.schemaVersion),
          ]
        : []),
    ),
    orderBy: (table, { desc: orderDesc }) => [
      orderDesc(table.completedAt),
      sql`rowid DESC`,
    ],
  });
  if (
    !job?.startedAt ||
    job.matchCount <= 0 ||
    !sameGeneration(job, generationKey) ||
    !(
      job.startedAt.getTime() <= Date.now() &&
      Date.now() - job.startedAt.getTime() < 15 * 60_000
    )
  ) {
    return null;
  }

  if (versions?.schemaVersion === 2) {
    const manifest = analysisReportManifestV2Schema.safeParse(
      safeParseJson<unknown>(job.reportManifest),
    );
    if (
      !manifest.success ||
      manifest.data.engine !== "trial_matcher" ||
      manifest.data.inputSnapshot.contentHash !== contextHash
    ) {
      return null;
    }
  }

  // Check assessment limit matches (default runs use the same limit)
  if (
    typeof assessmentLimit === "number" &&
    job.assessmentLimit !== assessmentLimit
  ) {
    return null;
  }

  // Verify trial matches still exist in D1
  const [row] = await db
    .select({ value: count() })
    .from(clinicalTrialMatches)
    .where(
      and(
        eq(clinicalTrialMatches.patientId, patientId),
        eq(clinicalTrialMatches.contextHash, contextHash),
        eq(clinicalTrialMatches.resultSetId, job.id),
        eq(clinicalTrialMatches.promptVersion, versions.promptVersion),
        eq(clinicalTrialMatches.schemaVersion, versions.schemaVersion),
      ),
    );
  if (!row || row.value !== job.matchCount) {
    return null;
  }

  return job;
}

function buildSingleTrialAssessmentIdempotencyKey(input: {
  patientId: string;
  trialId: string;
  contextHash: string;
}): string {
  return [
    "trial-matcher",
    SINGLE_TRIAL_ASSESSMENT_JOB_TYPE,
    input.patientId.trim(),
    input.trialId.trim(),
    input.contextHash.trim(),
  ].join(":");
}

async function markSingleTrialAssessmentJobFailed(
  jobId: string,
  error: string,
): Promise<void> {
  const now = new Date();
  await db
    .update(llmJobs)
    .set({
      status: "failed",
      lastError: error.substring(0, 500),
      completedAt: now,
      idempotencyKey: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(llmJobs.id, jobId),
        eq(llmJobs.worker, "trial-matcher"),
        eq(llmJobs.jobType, SINGLE_TRIAL_ASSESSMENT_JOB_TYPE),
      ),
    );
}

function isActiveJobUniqueConstraintError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const message = error.message.toLowerCase();
  return (
    message.includes("trial_matching_jobs_active_patient_version_unique") ||
    message.includes("trial_matching_jobs_active_patient_unique") ||
    (message.includes("unique constraint failed") &&
      message.includes("trial_matching_jobs.patient_id") &&
      message.includes("trial_matching_jobs.prompt_version") &&
      message.includes("trial_matching_jobs.schema_version"))
  );
}

function isTrialMatchingJobIdConflictError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const message = error.message.toLowerCase();
  return (
    message.includes("trial_matching_jobs.id") ||
    message.includes("unique constraint failed: trial_matching_jobs.id")
  );
}

function isLlmJobIdempotencyConstraintError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const message = error.message.toLowerCase();
  return (
    message.includes("llm_jobs_idempotency_key_unique") ||
    message.includes("unique constraint failed: llm_jobs.idempotency_key")
  );
}

function mapJobRecord(
  job: TrialMatchingJobRecord,
  liveMatchCount?: number,
  trialSearchPdfKey?: string | null,
): TrialMatchingJobSummary {
  return {
    id: job.id,
    status: job.status,
    trialSearchPdfKey: trialSearchPdfKey ?? null,
    traceId: job.traceId ?? null,
    snapshotId: job.snapshotId ?? null,
    contextHash: job.contextHash,
    assessmentLimit: job.assessmentLimit,
    matchCount: job.matchCount,
    liveMatchCount: liveMatchCount ?? job.matchCount,
    lastError: job.lastError ?? null,
    queuedAt: toIso(job.queuedAt),
    startedAt: toIso(job.startedAt),
    completedAt: toIso(job.completedAt),
    updatedAt: toIso(job.updatedAt),
    createdAt: toIso(job.createdAt),
    attempt: 0,
    ...resolveAnalysisReportCompatibility("trial_matcher", job),
    reportManifest: safeParseJson<Record<string, unknown>>(job.reportManifest),
  };
}

function toIso(
  value: Date | string | number | null | undefined,
): string | null {
  if (!value) return null;
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "number") {
    return new Date(value).toISOString();
  }
  return new Date(value).toISOString();
}

export { PaymentRequiredError };
