import { getWorkerDb } from "@workers/shared/database";
import type { SnapshotRecord } from "@workers/shared/patient-snapshot";
import { finalizeJobPayment } from "@workers/shared/payment";
import {
  type GuidelineQueueMessage,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { and, eq, sql } from "drizzle-orm";
import { analysisArtifactId } from "~/lib/analysis-report/artifact-identity";
import type { AnalysisReportVersions } from "~/lib/analysis-report/versioning";
import { fenceDatabaseWrites } from "~/lib/database/fenced-writes";
import {
  guidelineAnalysisRuns,
  guidelineJobs,
  integrationDeadLetters,
} from "~/lib/database/schema";
import type { GuidelineAnalysisAudience } from "~/lib/guideline/contract";
import {
  completePersistedAnalysisReportUpgradeByJob,
  releaseFailedAnalysisReportUpgradeJob,
} from "~/lib/services/analysis-report-upgrade.server";
import { computeGuidelineRetryPlan } from "./retry";
import {
  type GuidelineAnalysisRow,
  type GuidelineRouteContext,
  MODEL_NAME,
} from "./shared";
import { GUIDELINE_QUEUE_NAME } from "./utils";

export type GuidelineJobRow = typeof guidelineJobs.$inferSelect;

export async function ensureGuidelineAnalysisRunSeed(
  context: GuidelineRouteContext,
  input: {
    executionId?: string;
    patientId: string;
    guidelineId: string;
    audience: GuidelineAnalysisAudience;
    snapshot: SnapshotRecord;
    language: string;
    versions: AnalysisReportVersions;
  },
): Promise<void> {
  const db = getWorkerDb(context.env, context.executionGuard);
  const now = new Date();
  await db
    .insert(guidelineAnalysisRuns)
    .values({
      id: analysisArtifactId(
        "guideline",
        input.executionId ?? context.executionGuard?.jobId,
      ),
      patientId: input.patientId,
      guidelineId: input.guidelineId,
      audience: input.audience,
      snapshotId: input.snapshot.id,
      contextHash: input.snapshot.inputHash,
      language: normalizeQueueLanguage(input.language),
      ...input.versions,
      generationKey: null,
      summary: null,
      sections: null,
      analysis: "{}",
      model: MODEL_NAME,
      status: "pending",
      currentStage: "initializing",
      latencyMs: 0,
      metadata: null,
      generatedAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();
}

export async function updateGuidelineAnalysisStage(
  context: GuidelineRouteContext,
  input: {
    executionId?: string;
    patientId: string;
    guidelineId: string;
    audience: GuidelineAnalysisAudience;
    contextHash: string;
    language: string;
    stage: "loading_context" | "analyzing_compliance";
    versions: AnalysisReportVersions;
  },
): Promise<void> {
  const db = getWorkerDb(context.env, context.executionGuard);
  await db
    .update(guidelineAnalysisRuns)
    .set({ currentStage: input.stage, updatedAt: new Date() })
    .where(
      and(
        eq(
          guidelineAnalysisRuns.id,
          analysisArtifactId(
            "guideline",
            input.executionId ?? context.executionGuard?.jobId,
          ),
        ),
        sql`${guidelineAnalysisRuns.status} <> 'completed'`,
        eq(guidelineAnalysisRuns.patientId, input.patientId),
        eq(guidelineAnalysisRuns.guidelineId, input.guidelineId),
        eq(guidelineAnalysisRuns.audience, input.audience),
        eq(guidelineAnalysisRuns.contextHash, input.contextHash),
        eq(guidelineAnalysisRuns.language, input.language),
        eq(guidelineAnalysisRuns.promptVersion, input.versions.promptVersion),
        eq(guidelineAnalysisRuns.schemaVersion, input.versions.schemaVersion),
      ),
    );
}

export async function resetFailedGuidelineAnalysisRun(
  context: GuidelineRouteContext,
  input: {
    executionId?: string;
    patientId: string;
    guidelineId: string;
    audience: GuidelineAnalysisAudience;
    contextHash: string;
    language: string;
    versions: AnalysisReportVersions;
  },
): Promise<void> {
  const db = getWorkerDb(context.env, context.executionGuard);
  const now = new Date();
  await db
    .update(guidelineAnalysisRuns)
    .set({
      status: "pending",
      currentStage: "initializing",
      updatedAt: now,
    })
    .where(
      and(
        eq(
          guidelineAnalysisRuns.id,
          analysisArtifactId(
            "guideline",
            input.executionId ?? context.executionGuard?.jobId,
          ),
        ),
        sql`${guidelineAnalysisRuns.status} <> 'completed'`,
        eq(guidelineAnalysisRuns.patientId, input.patientId),
        eq(guidelineAnalysisRuns.guidelineId, input.guidelineId),
        eq(guidelineAnalysisRuns.audience, input.audience),
        eq(guidelineAnalysisRuns.contextHash, input.contextHash),
        eq(guidelineAnalysisRuns.language, input.language),
        eq(guidelineAnalysisRuns.promptVersion, input.versions.promptVersion),
        eq(guidelineAnalysisRuns.schemaVersion, input.versions.schemaVersion),
        eq(guidelineAnalysisRuns.status, "failed"),
      ),
    );
}

// Only the failed winning attempt may update its immutable artifact or DLQ
// record after settlement. Terminalization clears the lease trace ID; the
// dispatch generation survives and changes on replay.
function committedFailureDb(
  context: GuidelineRouteContext,
  dispatchGeneration: number | undefined,
) {
  const db = getWorkerDb(context.env);
  const guard = context.executionGuard;
  if (!guard) return db;
  return fenceDatabaseWrites(
    db,
    sql`EXISTS (
    SELECT 1 FROM llm_jobs AS settled
    WHERE settled.id = ${guard.jobId} AND settled.status = 'failed'
      AND settled.attempt = ${guard.attempt} AND settled.dispatch_generation = ${dispatchGeneration}
  )`,
  );
}

export async function markGuidelineAnalysisRunFailure(
  context: GuidelineRouteContext,
  input: {
    executionId?: string;
    patientId: string;
    guidelineId: string;
    audience: GuidelineAnalysisAudience;
    contextHash: string;
    language: string;
    previous: GuidelineAnalysisRow | null;
    versions: AnalysisReportVersions;
  },
  dispatchGeneration: number | undefined,
): Promise<void> {
  const db = committedFailureDb(context, dispatchGeneration);
  const now = new Date();

  await db
    .update(guidelineAnalysisRuns)
    .set({ status: "failed", updatedAt: now })
    .where(
      and(
        eq(
          guidelineAnalysisRuns.id,
          analysisArtifactId(
            "guideline",
            input.executionId ?? context.executionGuard?.jobId,
          ),
        ),
        sql`${guidelineAnalysisRuns.status} <> 'completed'`,
        eq(guidelineAnalysisRuns.patientId, input.patientId),
        eq(guidelineAnalysisRuns.guidelineId, input.guidelineId),
        eq(guidelineAnalysisRuns.audience, input.audience),
        eq(guidelineAnalysisRuns.contextHash, input.contextHash),
        eq(guidelineAnalysisRuns.language, input.language),
        eq(guidelineAnalysisRuns.promptVersion, input.versions.promptVersion),
        eq(guidelineAnalysisRuns.schemaVersion, input.versions.schemaVersion),
      ),
    );
}

export function determineRetryPlan(
  job: GuidelineJobRow,
  error?: Error,
): {
  retry: boolean;
  delaySeconds?: number;
} {
  return computeGuidelineRetryPlan({
    queuedAt: job.queuedAt,
    attempts: job.attempts,
    maxAttempts: job.maxAttempts,
    error,
  });
}

export async function markGuidelineJobProcessing(
  context: GuidelineRouteContext,
  jobId: string,
): Promise<GuidelineJobRow | null> {
  const db = getWorkerDb(context.env, context.executionGuard);
  const records = await db
    .select()
    .from(guidelineJobs)
    .where(eq(guidelineJobs.id, jobId))
    .limit(1);
  const job = records[0];
  if (!job) {
    return null;
  }
  const now = new Date();
  const startedAt = job.startedAt ?? now;
  const attempts = context.executionGuard?.attempt ?? (job.attempts ?? 0) + 1;
  await db
    .update(guidelineJobs)
    .set({
      status: "processing",
      attempts,
      startedAt,
      updatedAt: now,
      nextAttemptAt: null,
      lastError: null,
    })
    .where(eq(guidelineJobs.id, jobId));
  return {
    ...job,
    status: "processing",
    attempts,
    startedAt,
    updatedAt: now,
    nextAttemptAt: null,
    lastError: null,
  };
}

export async function markGuidelineJobCompleted(
  context: GuidelineRouteContext,
  job: GuidelineJobRow,
  result: { result?: unknown; resultId?: string | null },
  jobType?: "recommendation" | "analysis",
  recommendationOutcome: "result" | "not_applicable" = "result",
): Promise<GuidelineJobRow> {
  const db = getWorkerDb(context.env, context.executionGuard);
  const now = new Date();
  let resultJson = job.result ?? null;
  if (result.result !== undefined) {
    try {
      resultJson = JSON.stringify(result.result);
    } catch {
      resultJson = null;
    }
  }
  const resultId = result.resultId ?? job.resultId ?? null;
  await db
    .update(guidelineJobs)
    .set({
      status: "completed",
      result: resultJson,
      resultId,
      completedAt: now,
      updatedAt: now,
      lastError: null,
      nextAttemptAt: null,
    })
    .where(eq(guidelineJobs.id, job.id));

  // Finalize payment - confirm credit usage on success
  const serviceType =
    jobType === "recommendation"
      ? "guideline_recommendation"
      : "guideline_analysis";
  if (jobType === "analysis") {
    await completePersistedAnalysisReportUpgradeByJob({
      database: db,
      engine: "guideline",
      jobId: job.id,
      generatedVersions: {
        promptVersion: job.promptVersion ?? 1,
        schemaVersion: job.schemaVersion ?? 1,
      },
      completedAt: now.toISOString(),
    });
  }
  if (!context.executionGuard)
    await finalizeJobPayment(
      db,
      job.id,
      serviceType,
      recommendationOutcome !== "not_applicable",
    );

  return {
    ...job,
    status: "completed",
    result: resultJson,
    resultId,
    completedAt: now,
    updatedAt: now,
    lastError: null,
    nextAttemptAt: null,
  };
}

export async function markGuidelineJobFailure(
  context: GuidelineRouteContext,
  job: GuidelineJobRow,
  error: Error,
  plan: { retry: boolean; delaySeconds?: number },
  jobType?: "recommendation" | "analysis",
): Promise<void> {
  const db = getWorkerDb(context.env, context.executionGuard);
  const now = new Date();
  await db
    .update(guidelineJobs)
    .set({
      status: plan.retry ? "queued" : "failed",
      lastError: error.message,
      nextAttemptAt:
        plan.retry && plan.delaySeconds
          ? new Date(now.getTime() + plan.delaySeconds * 1000)
          : null,
      completedAt: plan.retry ? null : now,
      updatedAt: now,
    })
    .where(eq(guidelineJobs.id, job.id));

  // Finalize payment - refund credit on actual failure (not retry)
  if (!plan.retry && !context.executionGuard) {
    const serviceType =
      jobType === "recommendation"
        ? "guideline_recommendation"
        : "guideline_analysis";
    await finalizeJobPayment(db, job.id, serviceType, false);
    if (jobType !== "recommendation") {
      await releaseFailedAnalysisReportUpgradeJob({
        database: db,
        engine: "guideline",
        jobId: job.id,
        error: error.message,
      });
    }
  }
}

export async function recordGuidelineDeadLetter(
  context: GuidelineRouteContext,
  job: GuidelineJobRow,
  payload: GuidelineQueueMessage,
  error: Error,
  dispatchGeneration: number | undefined,
): Promise<void> {
  const db = committedFailureDb(context, dispatchGeneration);
  const now = new Date();
  const id = `guideline:${job.id}`;
  const values = {
    id,
    queueName: GUIDELINE_QUEUE_NAME,
    payload: JSON.stringify({
      jobId: job.id,
      type: job.type,
      payload,
    }),
    lastError: error.message,
    attempts: job.attempts,
    status: "pending" as const,
    createdAt: now,
    updatedAt: now,
  };
  await db
    .insert(integrationDeadLetters)
    .values(values)
    .onConflictDoUpdate({
      target: integrationDeadLetters.id,
      set: {
        payload: values.payload,
        lastError: values.lastError,
        attempts: values.attempts,
        updatedAt: now,
      },
    });
}

export async function loadGuidelineJob(
  context: GuidelineRouteContext,
  jobId: string,
): Promise<GuidelineJobRow | null> {
  const db = getWorkerDb(context.env, context.executionGuard);
  const records = await db
    .select()
    .from(guidelineJobs)
    .where(eq(guidelineJobs.id, jobId))
    .limit(1);
  return records[0] ?? null;
}
