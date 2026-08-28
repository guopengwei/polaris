import { getWorkerDb } from "@workers/shared/database";
import { HttpError } from "@workers/shared/errors";
import { isLlmJobRuntimeV2SecondOpinionEnabled } from "@workers/shared/llm-jobs/flags";
import {
  createLlmJob,
  ensureClaimableLlmJob,
} from "@workers/shared/llm-jobs/runtime";
import {
  loadLatestSnapshot,
  loadSnapshotByHash,
} from "@workers/shared/patient-snapshot";
import {
  createLlmJobQueueMessage,
  createSecondOpinionQueueMessage,
} from "@workers/shared/queues";
import { and, desc, eq, inArray } from "drizzle-orm";
import { buildVersionedAnalysisKey } from "~/lib/analysis-report/prompt-contract";
import {
  type AnalysisReportVersions,
  getRequestedAnalysisReportVersions,
} from "~/lib/analysis-report/versioning";
import {
  guidelineAnalysisRuns,
  guidelineJobs,
  secondOpinionReports,
} from "~/lib/database/schema";
import { safeParseJson } from "~/lib/json";
import { MAX_JOB_LATENCY_MS, SECOND_OPINION_MAX_ATTEMPTS } from "./retry";
import {
  buildSecondOpinionLanguageCandidates,
  normaliseSecondOpinionLanguage,
} from "./serialize";
import type { SecondOpinionRouteContext } from "./shared";

type SecondOpinionJobRow = typeof guidelineJobs.$inferSelect;
type SecondOpinionRow = typeof secondOpinionReports.$inferSelect;

export type SecondOpinionScheduleRequest = {
  jobId?: string;
  patientId: string;
  guidelineId: string;
  contextHash?: string;
  questions?: unknown[];
  force?: boolean;
  language?: string;
  recoveryDeadLetterId?: string;
  recoveryOriginalJobId?: string;
};

type SecondOpinionScheduleJobResult = {
  id: string | null;
  contextHash: string;
  cached: boolean;
  queued: boolean;
};

function normalizeSuppliedJobId(jobId: string | undefined): string | undefined {
  const normalized = jobId?.trim();
  return normalized ? normalized : undefined;
}

export async function loadSecondOpinionByContextOnly(
  context: SecondOpinionRouteContext,
  input: {
    patientId: string;
    guidelineId: string;
    contextHash: string;
    questionHash: string;
    language: string;
    versions?: AnalysisReportVersions;
  },
): Promise<SecondOpinionRow | null> {
  const db = getWorkerDb(context.env);
  const resolvedLanguage = normaliseSecondOpinionLanguage(input.language);
  const languageCandidates =
    buildSecondOpinionLanguageCandidates(resolvedLanguage);
  const records = await db
    .select()
    .from(secondOpinionReports)
    .where(
      and(
        eq(secondOpinionReports.patientId, input.patientId),
        eq(secondOpinionReports.guidelineId, input.guidelineId),
        eq(secondOpinionReports.contextHash, input.contextHash),
        eq(secondOpinionReports.questionHash, input.questionHash),
        inArray(secondOpinionReports.language, languageCandidates),
        ...(input.versions
          ? [
              eq(
                secondOpinionReports.promptVersion,
                input.versions.promptVersion,
              ),
              eq(
                secondOpinionReports.schemaVersion,
                input.versions.schemaVersion,
              ),
            ]
          : []),
      ),
    )
    .orderBy(desc(secondOpinionReports.generatedAt))
    .limit(1);
  return records[0] ?? null;
}

async function loadLatestInFlightSecondOpinionJob(
  context: SecondOpinionRouteContext,
  input: {
    patientId: string;
    guidelineId: string;
    contextHash: string;
    questionHash: string;
    language: string;
    versions: AnalysisReportVersions;
  },
): Promise<SecondOpinionJobRow | null> {
  const db = getWorkerDb(context.env);
  const language = normaliseSecondOpinionLanguage(input.language);
  const records = await db
    .select()
    .from(guidelineJobs)
    .where(
      and(
        eq(guidelineJobs.type, "second-opinion"),
        eq(guidelineJobs.patientId, input.patientId),
        eq(guidelineJobs.guidelineId, input.guidelineId),
        eq(guidelineJobs.contextHash, input.contextHash),
        eq(guidelineJobs.questionHash, input.questionHash),
        eq(guidelineJobs.language, language),
        eq(guidelineJobs.promptVersion, input.versions.promptVersion),
        eq(guidelineJobs.schemaVersion, input.versions.schemaVersion),
        inArray(guidelineJobs.status, ["queued", "processing"]),
      ),
    )
    .orderBy(desc(guidelineJobs.queuedAt))
    .limit(1);

  const job = records[0] ?? null;
  if (!job) return null;

  if (Date.now() - job.queuedAt.getTime() > MAX_JOB_LATENCY_MS) {
    return null;
  }

  return job;
}

export async function createSecondOpinionJobImpl(
  context: SecondOpinionRouteContext,
  input: {
    jobId?: string;
    patientId: string;
    guidelineId: string;
    contextHash?: string;
    questions: string[];
    questionHash: string;
    force?: boolean;
    language?: string;
    recoveryDeadLetterId?: string;
    recoveryOriginalJobId?: string;
  },
): Promise<{
  id: string | null;
  contextHash: string;
  cached: boolean;
  queued: boolean;
}> {
  const db = getWorkerDb(context.env);
  const runtimeV2Enabled = isLlmJobRuntimeV2SecondOpinionEnabled(context.env);
  const versions = getRequestedAnalysisReportVersions(
    context.env,
    "second_opinion",
  );
  const queue = (context.env as Env & { SECOND_OPINION_QUEUE?: Queue })
    .SECOND_OPINION_QUEUE;
  if (!queue) {
    throw new HttpError(503, "Second opinion queue is not configured", {
      code: "second_opinion_queue_missing",
    });
  }

  const snapshot = input.contextHash
    ? await loadSnapshotByHash(context, input.patientId, input.contextHash)
    : await loadLatestSnapshot(context, input.patientId);
  if (!snapshot) {
    throw new HttpError(
      400,
      input.contextHash
        ? "No context snapshot found for provided hash"
        : "No context snapshot available for patient",
      {
        code: "snapshot_missing",
        expose: true,
      },
    );
  }

  const language = normaliseSecondOpinionLanguage(input.language);
  const suppliedJobId = normalizeSuppliedJobId(input.jobId);

  const guidelineDependency =
    versions.schemaVersion === 2
      ? await db.query.guidelineAnalysisRuns.findFirst({
          where: and(
            eq(guidelineAnalysisRuns.patientId, input.patientId),
            eq(guidelineAnalysisRuns.guidelineId, input.guidelineId),
            eq(guidelineAnalysisRuns.contextHash, snapshot.inputHash),
            eq(guidelineAnalysisRuns.language, language),
            eq(guidelineAnalysisRuns.status, "completed"),
            eq(guidelineAnalysisRuns.promptVersion, 2),
            eq(guidelineAnalysisRuns.schemaVersion, 2),
          ),
          orderBy: (table, { desc: orderDesc }) => [
            orderDesc(table.generatedAt),
          ],
        })
      : null;
  if (versions.schemaVersion === 2 && !guidelineDependency) {
    throw new HttpError(
      409,
      "A current guideline analysis is required before second opinion",
      {
        code: "report_dependency_upgrade_required",
        expose: true,
      },
    );
  }

  if (suppliedJobId) {
    const existingJob = await loadJob(context, suppliedJobId);
    if (existingJob) {
      assertSuppliedSecondOpinionJobMatches(existingJob, {
        patientId: input.patientId,
        guidelineId: input.guidelineId,
        contextHash: snapshot.inputHash,
        questionHash: input.questionHash,
        language,
        versions,
      });
      return reuseSuppliedSecondOpinionJob(context, existingJob);
    }
  }

  const inFlight = await loadLatestInFlightSecondOpinionJob(context, {
    patientId: input.patientId,
    guidelineId: input.guidelineId,
    contextHash: snapshot.inputHash,
    questionHash: input.questionHash,
    language,
    versions,
  });

  if (inFlight) {
    return {
      id: inFlight.id,
      contextHash: snapshot.inputHash,
      cached: false,
      queued: false,
    };
  }

  if (!input.force) {
    const existingOpinion = await loadSecondOpinionByContextOnly(context, {
      patientId: input.patientId,
      guidelineId: input.guidelineId,
      contextHash: snapshot.inputHash,
      questionHash: input.questionHash,
      language,
      versions,
    });
    if (existingOpinion?.status === "completed") {
      return {
        id: null,
        contextHash: snapshot.inputHash,
        cached: true,
        queued: false,
      };
    }
  }

  const jobId = suppliedJobId ?? crypto.randomUUID();
  const now = new Date();
  const recovery =
    input.recoveryDeadLetterId && input.recoveryOriginalJobId
      ? {
          deadLetterId: input.recoveryDeadLetterId,
          originalJobId: input.recoveryOriginalJobId,
        }
      : undefined;
  const dependencyKeyBase = guidelineDependency
    ? `${guidelineDependency.id}:${input.questionHash}`
    : input.questionHash;
  const dependencyKey = recovery
    ? `${dependencyKeyBase}:recovery:${recovery.deadLetterId}`
    : input.force
      ? `${dependencyKeyBase}:forced-job:${jobId}`
      : dependencyKeyBase;
  try {
    await db.insert(guidelineJobs).values({
      id: jobId,
      type: "second-opinion",
      patientId: input.patientId,
      guidelineId: input.guidelineId,
      contextHash: snapshot.inputHash,
      questionHash: input.questionHash,
      language,
      ...versions,
      generationKey: buildVersionedAnalysisKey({
        engine: "second_opinion",
        ...versions,
        inputHash: snapshot.inputHash,
        language,
        audience: "patient",
        dependencyKey,
      }),
      status: "queued",
      attempts: 0,
      maxAttempts: SECOND_OPINION_MAX_ATTEMPTS,
      payload: JSON.stringify({
        analysisRunId: guidelineDependency?.id,
        questions: input.questions,
        force: input.force ?? false,
        language,
        recovery,
      }),
      queuedAt: now,
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    if (suppliedJobId && isSecondOpinionJobIdConflictError(error)) {
      const existingJob = await loadJob(context, suppliedJobId);
      if (existingJob) {
        assertSuppliedSecondOpinionJobMatches(existingJob, {
          patientId: input.patientId,
          guidelineId: input.guidelineId,
          contextHash: snapshot.inputHash,
          questionHash: input.questionHash,
          language,
          versions,
        });
        return reuseSuppliedSecondOpinionJob(context, existingJob);
      }
    }
    throw error;
  }

  if (runtimeV2Enabled) {
    await createLlmJob(db, {
      id: jobId,
      worker: "second-opinion",
      jobType: "second-opinion",
      patientId: input.patientId,
      requestedBy: input.patientId,
      phase: "default",
      priority: "interactive",
      maxAttempts: SECOND_OPINION_MAX_ATTEMPTS,
      ...versions,
      payload: {
        guidelineId: input.guidelineId,
        analysisRunId: guidelineDependency?.id,
        contextHash: snapshot.inputHash,
        questionHash: input.questionHash,
        questions: input.questions,
        force: input.force ?? false,
        language,
        recovery,
      },
      availableAt: now,
      queuedAt: now,
      legacyTable: "guideline_jobs",
      legacyJobId: jobId,
    });
  }

  const message = createSecondOpinionQueueMessage({
    jobId,
    patientId: input.patientId,
    guidelineId: input.guidelineId,
    analysisRunId: guidelineDependency?.id,
    contextHash: snapshot.inputHash,
    questionHash: input.questionHash,
    questions: input.questions,
    force: input.force ?? false,
    language,
    ...versions,
    metadata: recovery ? { recovery } : undefined,
  });
  const canonicalMessage = createLlmJobQueueMessage({
    jobId,
    worker: "second-opinion",
    jobType: "second-opinion",
    phase: "default",
    attempt: 0,
  });
  if (runtimeV2Enabled) {
    await queue.send(canonicalMessage);
  } else {
    await queue.send(message);
  }
  return {
    id: jobId,
    contextHash: snapshot.inputHash,
    cached: false,
    queued: true,
  };
}

function assertSuppliedSecondOpinionJobMatches(
  job: SecondOpinionJobRow,
  expected: {
    patientId: string;
    guidelineId: string;
    contextHash: string;
    questionHash: string;
    language: string;
    versions?: AnalysisReportVersions;
  },
) {
  const mismatched =
    job.type !== "second-opinion" ||
    job.patientId !== expected.patientId ||
    job.guidelineId !== expected.guidelineId ||
    job.contextHash !== expected.contextHash ||
    job.questionHash !== expected.questionHash ||
    normaliseSecondOpinionLanguage(job.language) !== expected.language ||
    (expected.versions !== undefined &&
      (job.promptVersion !== expected.versions.promptVersion ||
        job.schemaVersion !== expected.versions.schemaVersion));

  if (mismatched) {
    throw new HttpError(
      409,
      "Supplied jobId belongs to another second-opinion job",
      {
        code: "second_opinion_job_id_conflict",
        expose: true,
      },
    );
  }
}

async function reuseSuppliedSecondOpinionJob(
  context: SecondOpinionRouteContext,
  job: SecondOpinionJobRow,
): Promise<SecondOpinionScheduleJobResult> {
  if (job.status !== "completed") {
    await enqueueSecondOpinionJobMessage(context, job);
  }

  return {
    id: job.id,
    contextHash: job.contextHash ?? "",
    cached: job.status === "completed",
    queued: job.status !== "completed",
  };
}

async function enqueueSecondOpinionJobMessage(
  context: SecondOpinionRouteContext,
  job: SecondOpinionJobRow,
): Promise<void> {
  const queue = (context.env as Env & { SECOND_OPINION_QUEUE?: Queue })
    .SECOND_OPINION_QUEUE;
  if (!queue) {
    throw new HttpError(503, "Second opinion queue is not configured", {
      code: "second_opinion_queue_missing",
    });
  }

  if (!job.guidelineId || !job.contextHash || !job.questionHash) {
    throw new HttpError(409, "Stored second-opinion job is incomplete", {
      code: "second_opinion_job_incomplete",
      expose: true,
    });
  }

  const payload = safeParseJson<Record<string, unknown>>(job.payload) ?? {};
  const questions = Array.isArray(payload.questions)
    ? payload.questions.filter((question): question is string => {
        return typeof question === "string";
      })
    : [];
  const force = typeof payload.force === "boolean" ? payload.force : undefined;
  const analysisRunId =
    typeof payload.analysisRunId === "string"
      ? payload.analysisRunId
      : undefined;

  if (isLlmJobRuntimeV2SecondOpinionEnabled(context.env)) {
    const db = getWorkerDb(context.env);
    const ensured = await ensureClaimableLlmJob(db, {
      id: job.id,
      worker: "second-opinion",
      jobType: "second-opinion",
      patientId: job.patientId,
      requestedBy: job.patientId,
      phase: "default",
      priority: "interactive",
      maxAttempts: job.maxAttempts ?? SECOND_OPINION_MAX_ATTEMPTS,
      promptVersion: job.promptVersion,
      schemaVersion: job.schemaVersion,
      payload: {
        guidelineId: job.guidelineId,
        analysisRunId,
        contextHash: job.contextHash,
        questionHash: job.questionHash,
        questions,
        force: force ?? false,
        language: job.language,
      },
      availableAt: new Date(),
      queuedAt: new Date(),
      legacyTable: "guideline_jobs",
      legacyJobId: job.id,
    });
    if (!ensured.shouldEnqueue) {
      return;
    }

    await queue.send(
      createLlmJobQueueMessage({
        jobId: job.id,
        worker: "second-opinion",
        jobType: "second-opinion",
        phase: ensured.job.phase,
        attempt: ensured.job.attempt,
      }),
    );
    return;
  }

  await queue.send(
    createSecondOpinionQueueMessage({
      jobId: job.id,
      patientId: job.patientId,
      guidelineId: job.guidelineId,
      analysisRunId,
      contextHash: job.contextHash,
      questionHash: job.questionHash,
      questions,
      force,
      language: job.language,
      promptVersion: job.promptVersion,
      schemaVersion: job.schemaVersion,
    }),
  );
}

function isSecondOpinionJobIdConflictError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const message = error.message.toLowerCase();
  return (
    message.includes("guideline_jobs.id") ||
    message.includes("unique constraint failed: guideline_jobs.id")
  );
}

export async function loadJob(
  context: SecondOpinionRouteContext,
  jobId: string,
): Promise<SecondOpinionJobRow | null> {
  const db = getWorkerDb(context.env);
  const records = await db
    .select()
    .from(guidelineJobs)
    .where(eq(guidelineJobs.id, jobId))
    .limit(1);
  return records[0] ?? null;
}
