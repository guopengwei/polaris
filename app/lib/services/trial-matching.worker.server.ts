import {
  createSingleTrialAssessmentQueueMessage,
  createTrialMatchingQueueMessage,
  enqueueSingleTrialAssessmentMessage,
  enqueueTrialMatchingMessage,
} from "@workers/shared/queues";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import {
  clinicalTrialMatches,
  patientContextSnapshots,
  trialMatchingJobs,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync";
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

export type TrialMatchingJobSummary = {
  id: string;
  status: TrialMatchingJobRecord["status"];
  traceId: string | null;
  snapshotId: string | null;
  contextHash: string;
  assessmentLimit: number;
  matchCount: number;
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

  return mapJobRecord(job);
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
    assessmentLimit?: number;
    language?: string;
    searchOverrides?: {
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
    strictLocation?: boolean;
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

  const activeJob = await findActiveTrialMatchingJob(input.patientId);
  if (activeJob) {
    return { jobId: activeJob.id, paymentRecordId: null };
  }

  const limit = clampTrialAssessmentLimit(input.assessmentLimit);
  const snapshot = await resolveSnapshot(input.patientId);
  if (!snapshot) {
    throw new Error(actionsT.insufficientData);
  }

  const now = new Date();
  const jobId = crypto.randomUUID();
  const traceId = crypto.randomUUID();
  let paymentRecordId: string | null = null;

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
      throw error;
    }

    const message = createTrialMatchingQueueMessage({
      jobId,
      patientId: input.patientId,
      requestedBy: input.requestedBy,
      snapshotId: snapshot.id ?? undefined,
      contextHash: snapshot.inputHash,
      assessmentLimit: limit,
      language: input.language,
      traceId,
      metadata: {
        assessmentLimit: limit,
        snapshotGeneratedAt: snapshot.generatedAt,
        searchOverrides: input.searchOverrides,
        strictLocation: input.strictLocation,
      },
    });

    await enqueueTrialMatchingMessage(queue, message);

    // Update payment record with the actual job ID (id already set, but keep metadata in sync)
    if (paymentRecordId) {
      await updateJobPaymentRecord(paymentRecordId, {
        jobId,
      });
    }

    return { jobId, paymentRecordId };
  } catch (error) {
    if (paymentRecordId) {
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

  const jobId = crypto.randomUUID();
  const traceId = crypto.randomUUID();
  let paymentRecordId: string | null = null;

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

function mapJobRecord(job: TrialMatchingJobRecord): TrialMatchingJobSummary {
  return {
    id: job.id,
    status: job.status,
    traceId: job.traceId ?? null,
    snapshotId: job.snapshotId ?? null,
    contextHash: job.contextHash,
    assessmentLimit: job.assessmentLimit,
    matchCount: job.matchCount,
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
