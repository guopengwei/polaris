import { getRuntimeBindings } from "@workers/shared/bindings";
import type { MetricsDispatcher } from "@workers/shared/metrics";
import { finalizeJobPayment, type ServiceType } from "@workers/shared/payment";
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { and, eq, isNull, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { mapCaseRefreshFailure } from "~/lib/case-refresh/failures";
import type { CanonicalJobTransitionV2 } from "~/lib/case-refresh/types";
import type * as schema from "~/lib/database/schema";
import { analysisReportUpgradeGrants, llmJobs } from "~/lib/database/schema";
import { isKnownLlmJobWorker } from "~/lib/llm-jobs/definitions";
import { isTerminalLlmJobState } from "~/lib/llm-jobs/fsm";
import { createLogger } from "~/lib/observability/logger";
import type { JobTransitionEventV1 } from "~/lib/services/condition-analysis-orchestrator";

import {
  invokeLlmJobMirrorHook,
  type LlmJobMirror,
  type LlmJobMirrorErrorMode,
  type LlmJobRow,
} from "./mirror";
import { sanitizeTransitionError } from "./transition-errors";

const diagnostics = createLogger("llm-job-terminalizer");

type Database = DrizzleD1Database<typeof schema>;

export type LlmJobTerminalizationOptions = {
  /** A delivery may publish follow-up work only if it won the terminal write. */
  readonly requireNewTransition?: boolean;
  readonly requireLiveLease?: boolean;
  readonly mirror?: LlmJobMirror;
  readonly mirrorErrorMode?: LlmJobMirrorErrorMode;
  readonly logger?: Pick<Console, "error" | "warn">;
  readonly metrics?: Pick<MetricsDispatcher, "record">;
  readonly requestId?: string;
  readonly traceId?: string;
};

export type LlmJobOwnerTerminalizerResult = {
  readonly repaired?: boolean;
  readonly refundOnCompletion?: boolean;
};

export type RecoveredCompletion = {
  status: "completed";
  resultRef?: string | null;
};
export interface LlmJobOwnerTerminalizer {
  /** A publication can commit before the original worker writes its intent. */
  recoverCompletion?(job: LlmJobRow): Promise<RecoveredCompletion | undefined>;
  complete(
    job: LlmJobRow,
    result: unknown,
  ): Promise<LlmJobOwnerTerminalizerResult | undefined>;
  fail(
    job: LlmJobRow,
    code: string,
  ): Promise<LlmJobOwnerTerminalizerResult | undefined>;
}

export type TerminalizeLlmJobInput = {
  readonly jobId: string;
  readonly owner: LlmJobOwnerTerminalizer;
  /** Recovery must act only on the generation and lease it observed. */
  readonly expected?: Pick<
    LlmJobRow,
    | "dispatchGeneration"
    | "phase"
    | "jobType"
    | "status"
    | "updatedAt"
    | "leaseExpiresAt"
  >;
  readonly outcome:
    | {
        readonly status: "completed";
        readonly result?: unknown;
        readonly resultRef?: string | null;
      }
    | { readonly status: "failed"; readonly code: string };
  readonly attempt?: number;
  readonly traceId?: string | null;
  readonly nowMs?: number;
};

const analysisEngineByWorker = {
  "deep-search": "deep_search",
  "molecular-tumor-board": "molecular_tumor_board",
  guideline: "guideline",
  "second-opinion": "second_opinion",
  "trial-matcher": "trial_matcher",
} as const;

function paymentServiceForJob(job: LlmJobRow): ServiceType | null {
  switch (job.worker) {
    case "document":
      return "document_ingestion";
    case "deep-search":
      return "deep_search";
    case "molecular-tumor-board":
      return "molecular_tumor_board";
    case "second-opinion":
      return "second_opinion";
    case "trial-matcher":
      return "trial_matcher";
    case "guideline":
      return job.jobType === "recommendation"
        ? "guideline_recommendation"
        : "guideline_analysis";
    case "pro-reports":
      return job.jobType === "his_export"
        ? "his_export"
        : job.jobType === "patient_education"
          ? "patient_education"
          : null;
    default:
      return null;
  }
}

function recordMetric(
  options: LlmJobTerminalizationOptions,
  name:
    | "llm_job.terminalized"
    | "llm_job.terminal_sync_failed"
    | "llm_job.owner_state_repaired"
    | "llm_job.stale_write_skipped",
  job: LlmJobRow,
  failureCode: string,
  error?: string,
) {
  options.metrics?.record(name, {
    dims: {
      worker: job.worker || "unknown",
      jobType: job.jobType || "unknown",
      phase: job.phase || "default",
      status: job.status || "unknown",
      failureCode,
    },
    values: {
      count: 1,
      attempt: job.attempt,
      sweepAttempts: job.sweepAttempts,
    },
    traceId: job.traceId ?? options.traceId,
    requestId: options.requestId,
    error,
  });
}

async function readJob(db: Database, jobId: string) {
  const [job] = await db
    .select()
    .from(llmJobs)
    .where(eq(llmJobs.id, jobId))
    .limit(1);
  return job ?? null;
}

async function releaseUpgrade(
  db: Database,
  job: LlmJobRow,
  code: string,
  now: Date,
) {
  const engine =
    analysisEngineByWorker[job.worker as keyof typeof analysisEngineByWorker];
  if (!engine) return;
  await db
    .update(analysisReportUpgradeGrants)
    .set({ jobId: null, lastError: code, updatedAt: now })
    .where(
      and(
        eq(analysisReportUpgradeGrants.engine, engine),
        eq(analysisReportUpgradeGrants.status, "active"),
        eq(analysisReportUpgradeGrants.jobId, job.id),
      ),
    );
}

async function publishTransition(
  job: LlmJobRow,
  state: "completed" | "failed",
) {
  try {
    const queue = getRuntimeBindings().queues.analysisOrchestrationEvents;
    if (queue) {
      await queue.send({
        eventId: crypto.randomUUID(),
        jobId: job.id,
        worker: job.worker,
        state,
        phase: job.phase,
        attempt: Math.max(1, job.attempt),
        maximumAttempts: job.maxAttempts,
        nextRetryAt: null,
        resultReference: state === "completed" ? job.resultRef : null,
        sanitizedErrorCode: sanitizeTransitionError(job.lastError),
        occurredAt: (job.updatedAt ?? new Date()).toISOString(),
      } satisfies JobTransitionEventV1);
    }
  } catch (error) {
    diagnostics.error(
      "Analysis orchestration transition delivery failed",
      {
        jobId: job.id,
        worker: isKnownLlmJobWorker(job.worker) ? job.worker : "unknown",
        state,
      },
      error,
    );
  }
  if (!job.refreshItemId) return;
  try {
    const caseRefreshQueue = getRuntimeBindings().queues.caseRefresh;
    if (!caseRefreshQueue) return;
    await caseRefreshQueue.send({
      version: 2,
      type: "canonical_job_transition",
      eventId: crypto.randomUUID(),
      refreshItemId: job.refreshItemId,
      canonicalJobId: job.id,
      state,
      resultArtifactId:
        state === "completed" ? (job.resultRef ?? undefined) : undefined,
      failureCode:
        state === "failed"
          ? (job.failureCode ?? "orchestration_failure")
          : undefined,
      occurredAt: (job.updatedAt ?? new Date()).getTime(),
    } satisfies CanonicalJobTransitionV2);
  } catch (error) {
    diagnostics.error(
      "Case Refresh transition delivery failed",
      {
        jobId: job.id,
        worker: isKnownLlmJobWorker(job.worker) ? job.worker : "unknown",
        state,
      },
      error,
    );
  }
}

/**
 * Owns the complete terminal ordering. Any owner or payment error is thrown
 * before the guarded canonical transition, leaving the job recoverable.
 */
export async function terminalizeLlmJob(
  db: Database,
  input: TerminalizeLlmJobInput,
  options: LlmJobTerminalizationOptions = {},
): Promise<boolean> {
  let job = await readJob(db, input.jobId);
  if (!job) return false;
  const expected = input.expected;
  if (
    expected &&
    (job.dispatchGeneration !== expected.dispatchGeneration ||
      job.phase !== expected.phase ||
      job.jobType !== expected.jobType ||
      job.status !== expected.status ||
      job.updatedAt.getTime() !== expected.updatedAt.getTime() ||
      job.leaseExpiresAt?.getTime() !== expected.leaseExpiresAt?.getTime())
  )
    return false;
  if (isTerminalLlmJobState(job.status)) {
    if (options.requireNewTransition) return false;
    if (job.status !== input.outcome.status)
      throw new Error(`llm_job_terminal_state_conflict:${job.id}`);
    return true;
  }
  if (
    (input.attempt !== undefined && input.attempt !== job.attempt) ||
    (input.traceId !== undefined && input.traceId !== job.traceId)
  )
    return false;
  // A durable intent belongs to its original winner. Only recovery may
  // finish an existing intent, never another live publisher's afterCommit.
  if (options.requireLiveLease && job.terminalOutcome) return false;
  const recovered =
    !job.terminalOutcome && input.outcome.status === "failed"
      ? await input.owner.recoverCompletion?.(job)
      : undefined;
  const requested = recovered ?? input.outcome;
  if (!job.terminalOutcome) {
    const [claimed] = await db
      .update(llmJobs)
      .set({ terminalOutcome: JSON.stringify(requested) })
      .where(
        and(
          eq(llmJobs.id, job.id),
          eq(llmJobs.status, job.status),
          eq(llmJobs.attempt, job.attempt),
          eq(llmJobs.dispatchGeneration, job.dispatchGeneration),
          eq(llmJobs.phase, job.phase),
          eq(llmJobs.jobType, job.jobType),
          expected
            ? and(
                eq(llmJobs.updatedAt, expected.updatedAt),
                expected.leaseExpiresAt
                  ? eq(llmJobs.leaseExpiresAt, expected.leaseExpiresAt)
                  : isNull(llmJobs.leaseExpiresAt),
              )
            : undefined,
          job.traceId === null
            ? isNull(llmJobs.traceId)
            : eq(llmJobs.traceId, job.traceId),
          isNull(llmJobs.terminalOutcome),
          // A late guarded owner write may land after the recovery read.
          // Never pin a failure on top of a completed owner.
          job.worker === "guideline" && requested.status === "failed"
            ? sql`NOT EXISTS (SELECT 1 FROM guideline_jobs g WHERE g.id=${job.legacyJobId ?? job.id} AND g.status='completed')`
            : undefined,
          job.worker === "trial-matcher" &&
            job.jobType === "trial-candidate-assessment" &&
            requested.status === "failed"
            ? sql`NOT EXISTS (SELECT 1 FROM trial_candidate_assessments a
                WHERE a.id=${job.id} AND a.patient_id=${job.patientId} AND a.lifecycle='current'
                AND a.snapshot_id=json_extract(${llmJobs.payload},'$.expectedSnapshotId')
                AND a.created_at=${llmJobs.createdAt}
                AND NOT EXISTS (SELECT 1 FROM trial_candidate_shadow_runs sh WHERE sh.assessment_id=a.id))`
            : undefined,
          job.worker === "guideline" && recovered
            ? sql`EXISTS (SELECT 1 FROM recoverable_guideline_results g WHERE g.job_id=${job.id} AND g.result_ref IS ${recovered.resultRef ?? null})`
            : undefined,
          options.requireLiveLease
            ? and(
                eq(llmJobs.status, "processing"),
                sql`${llmJobs.leaseExpiresAt} > unixepoch()`,
              )
            : undefined,
        ),
      )
      .returning();
    if (!claimed) return false;
    job = claimed;
  }
  const terminalIntent = job.terminalOutcome;
  if (!terminalIntent) return false;
  const outcome = JSON.parse(
    terminalIntent,
  ) as TerminalizeLlmJobInput["outcome"];
  if (outcome.status !== requested.status) return false;
  const desiredStatus = outcome.status;
  const failureCode = outcome.status === "failed" ? outcome.code : null;
  const safeFailureCode = sanitizeTransitionError(failureCode) ?? "none";

  try {
    const ownerResult =
      outcome.status === "completed"
        ? await input.owner.complete(job, outcome.result)
        : await input.owner.fail(job, safeFailureCode);
    if (ownerResult?.repaired) {
      recordMetric(
        options,
        "llm_job.owner_state_repaired",
        job,
        safeFailureCode,
      );
    }
    const serviceType = paymentServiceForJob(job);
    if (serviceType) {
      await finalizeJobPayment(
        db,
        job.id,
        serviceType,
        desiredStatus === "completed" && !ownerResult?.refundOnCompletion,
      );
    }
    if (desiredStatus === "failed") {
      await releaseUpgrade(
        db,
        job,
        safeFailureCode,
        new Date(input.nowMs ?? Date.now()),
      );
    }
  } catch (error) {
    recordMetric(
      options,
      "llm_job.terminal_sync_failed",
      job,
      safeFailureCode,
      sanitizeTransitionError(
        error instanceof Error ? error.message : String(error),
      ) ?? undefined,
    );
    throw error;
  }

  if (isTerminalLlmJobState(job.status)) {
    if (options.requireNewTransition) return false;
    if (job.status !== desiredStatus) {
      throw new Error(`llm_job_terminal_state_conflict:${job.id}`);
    }
    return true;
  }

  const now = new Date(input.nowMs ?? Date.now());
  const structuredFailure =
    desiredStatus === "failed"
      ? await mapCaseRefreshFailure({
          error: failureCode ?? "job_failed",
          phase: job.phase,
          attempt: job.attempt,
          retryable: false,
        })
      : null;
  const [terminal] = await db
    .update(llmJobs)
    .set({
      status: desiredStatus,
      idempotencyKey:
        job.jobType === "single-trial-assessment" ? null : job.idempotencyKey,
      resultRef:
        outcome.status === "completed"
          ? (outcome.resultRef ??
            (input.outcome.status === "completed"
              ? input.outcome.resultRef
              : null) ??
            job.resultRef)
          : job.resultRef,
      lastError: desiredStatus === "failed" ? safeFailureCode : null,
      failureCategory: structuredFailure?.category ?? null,
      failureCode: structuredFailure?.code ?? null,
      failurePhase: structuredFailure?.phase ?? null,
      failureRetryable: structuredFailure?.retryable ?? null,
      diagnosticFingerprint: structuredFailure?.diagnosticFingerprint ?? null,
      completedAt: now,
      claimedAt: null,
      leaseExpiresAt: null,
      dispatchPendingAt: null,
      traceId: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(llmJobs.id, job.id),
        eq(llmJobs.status, job.status),
        eq(llmJobs.attempt, input.attempt ?? job.attempt),
        eq(llmJobs.dispatchGeneration, job.dispatchGeneration),
        eq(llmJobs.terminalOutcome, terminalIntent),
        input.traceId === undefined
          ? undefined
          : input.traceId === null
            ? isNull(llmJobs.traceId)
            : eq(llmJobs.traceId, input.traceId),
      ),
    )
    .returning();

  if (!terminal) {
    recordMetric(options, "llm_job.stale_write_skipped", job, safeFailureCode);
    return false;
  }

  await invokeLlmJobMirrorHook(
    options.mirror,
    desiredStatus === "completed" ? "onCompleted" : "onFailed",
    { job: terminal },
    {
      mode: options.mirrorErrorMode,
      logger: options.logger,
    },
  );
  recordMetric(options, "llm_job.terminalized", terminal, safeFailureCode);
  await publishTransition(terminal, desiredStatus);
  // Direct successful deliveries own their own PDF afterCommit. Interrupted
  // owners recovered by the sweeper/claim need the same one-winner handoff.
  if (
    desiredStatus === "completed" &&
    terminal.worker === "guideline" &&
    terminal.jobType === "analysis" &&
    terminal.resultRef &&
    (!options.requireNewTransition || recovered)
  ) {
    const result = await db.get<{ language: string }>(
      sql`SELECT language FROM recoverable_guideline_results WHERE job_id=${terminal.id}`,
    );
    if (result)
      await enqueueReportPdfJob({
        queue: getRuntimeBindings().queues.pdf,
        logger: diagnostics,
        reportType: "guideline",
        reportId: terminal.resultRef,
        patientId: terminal.patientId,
        language: result.language,
        metadata: { sourceJobId: terminal.id },
      });
  }
  // Never execute a failed delivery's afterCommit after adopting success.
  return desiredStatus === input.outcome.status;
}
