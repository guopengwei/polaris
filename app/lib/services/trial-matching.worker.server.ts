import { isLlmJobRuntimeV2TrialMatcherEnabled } from "@workers/shared/llm-jobs/flags";
import {
  createLlmJob,
  ensureClaimableLlmJob,
} from "@workers/shared/llm-jobs/runtime";
import {
  createLlmJobQueueMessage,
  createSingleTrialAssessmentQueueMessage,
  createTrialMatchingQueueMessage,
  enqueueSingleTrialAssessmentMessage,
  enqueueTrialMatchingMessage,
} from "@workers/shared/queues";
import { and, count, desc, eq, inArray } from "drizzle-orm";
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
import { updatePatientContextSnapshot } from "~/lib/services/patient-context.server";
import { clampTrialAssessmentLimit } from "~/lib/services/trial-matching/constants";
import {
  PaymentRequiredError,
  processJobPayment,
  refundPaymentRecord,
  updateJobPaymentRecord,
} from "./payment-gate.server";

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
): Promise<TrialMatchingJobSummary | null> {
  const job = await db.query.trialMatchingJobs.findFirst({
    where: eq(trialMatchingJobs.patientId, patientId),
    orderBy: (table, { desc: orderDesc }) => [orderDesc(table.createdAt)],
  });

  if (!job) {
    return null;
  }

  const trialSearchPdf = await db.query.trialSearchPdfs.findFirst({
    where: and(
      eq(trialSearchPdfs.patientId, patientId),
      eq(trialSearchPdfs.contextHash, job.contextHash),
    ),
    orderBy: (table, { desc: orderDesc }) => [orderDesc(table.createdAt)],
  });

  // The worker updates matchCount incrementally per assess batch.
  // Use the job column directly instead of counting rows — row count
  // inflates to 100% immediately after provisional matches are written.
  return mapJobRecord(job, job.matchCount, trialSearchPdf?.pdfKey ?? null);
}

export type TrialMatchingJobResult = {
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
  },
): Promise<TrialMatchingJobResult> {
  const runtimeV2Enabled = isTrialMatcherRuntimeV2Enabled(env);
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

  if (suppliedJobId) {
    const activeSuppliedJob = await findActiveTrialMatchingJobById(
      suppliedJobId,
      input.patientId,
    );
    if (activeSuppliedJob) {
      await enqueueTrialMatchingJobForRecord(env, activeSuppliedJob, {
        language: input.language,
        searchOverrides: input.searchOverrides,
        strictLocation: input.strictLocation,
      });
      return { jobId: activeSuppliedJob.id, paymentRecordId: null };
    }
  }

  if (runtimeV2Enabled) {
    const activeCanonicalJob = await findActiveCanonicalTrialMatchingJob(
      input.patientId,
    );
    if (activeCanonicalJob) {
      return { jobId: activeCanonicalJob.id, paymentRecordId: null };
    }
  }

  const activeJob = await findActiveTrialMatchingJob(input.patientId);
  if (activeJob) {
    return { jobId: activeJob.id, paymentRecordId: null };
  }

  const limit = clampTrialAssessmentLimit(input.assessmentLimit);
  const snapshot = await resolveSnapshot(input.patientId);
  if (!snapshot) {
    throw new Error(actionsT.insufficientData);
  }

  // Cache check: if the last completed job used the same patient context
  // and search overrides, return it directly — no need to re-run.
  const cachedJob = await findCachedCompletedJob(
    input.patientId,
    snapshot.inputHash,
    input.searchOverrides,
    input.strictLocation,
    limit,
  );
  if (cachedJob) {
    return { jobId: cachedJob.id, paymentRecordId: null };
  }

  const now = new Date();
  const jobId = suppliedJobId ?? crypto.randomUUID();
  const traceId = crypto.randomUUID();
  let paymentRecordId: string | null = null;

  try {
    if (paymentMode === "charge") {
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
    }

    try {
      await db.insert(trialMatchingJobs).values({
        id: jobId,
        patientId: input.patientId,
        requestedBy: input.requestedBy,
        snapshotId: snapshot.id,
        contextHash: snapshot.inputHash,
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
        );
        if (activeConflict) {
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
        );
        if (activeConflict) {
          if (paymentRecordId) {
            await refundPaymentRecord(
              paymentRecordId,
              "trial_matching_duplicate_active_job",
            );
          }
          await enqueueTrialMatchingJobForRecord(env, activeConflict, {
            language: input.language,
            searchOverrides: input.searchOverrides,
            strictLocation: input.strictLocation,
          });
          return { jobId: activeConflict.id, paymentRecordId: null };
        }
      }
      throw error;
    }

    if (runtimeV2Enabled) {
      await createLlmJob(db, {
        id: jobId,
        worker: "trial-matcher",
        jobType: "trial-matching",
        patientId: input.patientId,
        requestedBy: input.requestedBy,
        phase: "search",
        priority: "interactive",
        maxAttempts: 5,
        payload: {
          patientId: input.patientId,
          requestedBy: input.requestedBy,
          snapshotId: snapshot.id ?? undefined,
          contextHash: snapshot.inputHash,
          assessmentLimit: limit,
          language: input.language,
          metadata: {
            phase: "search",
            assessmentLimit: limit,
            snapshotGeneratedAt: snapshot.generatedAt,
            searchOverrides: input.searchOverrides,
            strictLocation: input.strictLocation,
          },
        },
        availableAt: now,
        queuedAt: now,
        legacyTable: "trial_matching_jobs",
        legacyJobId: jobId,
      });
    }

    const legacyMessage = createTrialMatchingQueueMessage({
      jobId,
      patientId: input.patientId,
      requestedBy: input.requestedBy,
      snapshotId: snapshot.id ?? undefined,
      contextHash: snapshot.inputHash,
      assessmentLimit: limit,
      language: input.language,
      traceId,
      metadata: {
        phase: "search",
        assessmentLimit: limit,
        snapshotGeneratedAt: snapshot.generatedAt,
        searchOverrides: input.searchOverrides,
        strictLocation: input.strictLocation,
      },
    });
    const canonicalMessage = createLlmJobQueueMessage({
      jobId,
      worker: "trial-matcher",
      jobType: "trial-matching",
      phase: "search",
      attempt: 0,
      traceId,
    });

    if (runtimeV2Enabled) {
      await queue.send(canonicalMessage);
    } else {
      await enqueueTrialMatchingMessage(queue, legacyMessage);
    }

    // Update payment record with the actual job ID (id already set, but keep metadata in sync)
    if (paymentRecordId) {
      await updateJobPaymentRecord(paymentRecordId, {
        jobId,
      });
    }

    return { jobId, paymentRecordId };
  } catch (error) {
    if (paymentMode === "charge" && paymentRecordId) {
      await refundPaymentRecord(paymentRecordId, "trial_matching_error");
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
  const actionsT = uiCopy.dashboard.trials.actions;

  const queue = env.TRIAL_MATCHING_QUEUE;
  if (!queue) {
    throw new Error("TRIAL_MATCHING_QUEUE binding is not configured");
  }

  const match = await db.query.clinicalTrialMatches.findFirst({
    where: and(
      eq(clinicalTrialMatches.id, input.trialId),
      eq(clinicalTrialMatches.patientId, input.patientId),
    ),
  });
  const normalizedRequestedNctId = input.nctId.trim().toUpperCase();
  const normalizedMatchNctId = match?.nctId?.trim().toUpperCase();

  if (!match || normalizedMatchNctId !== normalizedRequestedNctId) {
    throw new Error(actionsT.trialNotFound);
  }
  const validatedNctId = match.nctId;

  const snapshot = await resolveSnapshot(input.patientId);
  if (!snapshot) {
    throw new Error(actionsT.insufficientData);
  }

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

    try {
      await createLlmJob(db, {
        id: jobId,
        worker: "trial-matcher",
        jobType: SINGLE_TRIAL_ASSESSMENT_JOB_TYPE,
        patientId: input.patientId,
        requestedBy: input.requestedBy,
        phase: "assess",
        priority: "interactive",
        maxAttempts: 5,
        traceId,
        idempotencyKey,
        payload: {
          patientId: input.patientId,
          trialId: input.trialId,
          nctId: validatedNctId,
          requestedBy: input.requestedBy,
          snapshotId: snapshot.id ?? undefined,
          contextHash: snapshot.inputHash,
          language: input.language,
          metadata: {
            snapshotGeneratedAt: snapshot.generatedAt,
          },
        },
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

    const message = createSingleTrialAssessmentQueueMessage({
      jobId,
      patientId: input.patientId,
      trialId: input.trialId,
      nctId: validatedNctId,
      requestedBy: input.requestedBy,
      contextHash: snapshot.inputHash,
      snapshotId: snapshot.id ?? undefined,
      language: input.language,
      traceId,
      metadata: {
        snapshotGeneratedAt: snapshot.generatedAt,
      },
    });

    await enqueueSingleTrialAssessmentMessage(queue, message);

    // Update payment record with the actual job ID (id already set, but keep metadata in sync)
    if (paymentRecordId) {
      await updateJobPaymentRecord(paymentRecordId, {
        jobId,
      });
    }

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
): Promise<SnapshotRecord | null> {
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
): Promise<TrialMatchingJobRecord | null> {
  const job = await db.query.trialMatchingJobs.findFirst({
    where: and(
      eq(trialMatchingJobs.patientId, patientId),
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
): Promise<TrialMatchingJobRecord | null> {
  const job = await db.query.trialMatchingJobs.findFirst({
    where: and(
      eq(trialMatchingJobs.id, jobId),
      eq(trialMatchingJobs.patientId, patientId),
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
      maxAttempts: 5,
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

    await queue.send(
      createLlmJobQueueMessage({
        jobId: job.id,
        worker: "trial-matcher",
        jobType: "trial-matching",
        phase: ensured.job.phase,
        attempt: ensured.job.attempt,
        traceId: job.traceId ?? undefined,
      }),
    );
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

/**
 * Find a recent completed job whose inputs match the current request.
 * Compares contextHash (patient medical context). When search overrides
 * are present we skip the cache because the job table doesn't store them
 * and results may differ.
 */
async function findCachedCompletedJob(
  patientId: string,
  contextHash: string,
  searchOverrides?: Record<string, unknown>,
  strictLocation?: boolean,
  assessmentLimit?: number,
): Promise<TrialMatchingJobRecord | null> {
  // If the user customized search parameters, skip cache — we can't
  // verify the previous run used the same overrides.
  const hasOverrides =
    searchOverrides && Object.keys(searchOverrides).length > 0;
  if (hasOverrides || strictLocation) {
    return null;
  }

  const job = await db.query.trialMatchingJobs.findFirst({
    where: and(
      eq(trialMatchingJobs.patientId, patientId),
      eq(trialMatchingJobs.contextHash, contextHash),
      eq(trialMatchingJobs.status, "completed"),
    ),
    orderBy: (table, { desc: orderDesc }) => [orderDesc(table.completedAt)],
  });
  if (!job || job.matchCount === 0) {
    return null;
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
      ),
    );
  if (!row || row.value === 0) {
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
    message.includes("trial_matching_jobs_active_patient_unique") ||
    message.includes("unique constraint failed: trial_matching_jobs.patient_id")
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
