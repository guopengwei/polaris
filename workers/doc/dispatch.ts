import type { Env } from "@workers/shared/bindings";
import {
  type DocumentQueueEnvelope,
  enqueueDocumentMessage,
} from "@workers/shared/queues";

export const workflowInstanceId = (jobId: string, generation: number) =>
  `document-${jobId}-g${generation}`;

export function documentExecutionEngine(env: Env, jobId: string, mime: string) {
  const percent = Number(env.DOC_WORKFLOW_PERCENT ?? 0);
  const cohort = Number.parseInt(jobId.slice(0, 8), 16) / 0x100000000;
  return env.DOCUMENT_WORKFLOW &&
    cohort * 100 < Math.min(100, percent) &&
    ["application/pdf", "image/png", "image/jpeg"].includes(mime)
    ? "workflow"
    : "queue";
}

export const eligiblePayment = `EXISTS (SELECT 1 FROM job_payment_records p
  WHERE p.job_id = document_processing_jobs.id AND p.service_type = 'document_ingestion'
  AND p.payment_status IN ('reserved','free_admin','free_trial','free_upgrade'))`;

/** A lost payment acknowledgement can arrive after the dispatch reconciler. */
export async function retainAuthorizedWorkflowUpload(env: Env, jobId: string) {
  return Boolean(
    await env.DB.prepare(
      `SELECT id FROM document_processing_jobs WHERE id=? AND execution_engine='workflow'
     AND (${eligiblePayment} OR status<>'queued')`,
    )
      .bind(jobId)
      .first(),
  );
}

export async function ensureDocumentExecution(
  env: Env,
  jobId: string,
  legacy?: { queue: Queue; message: DocumentQueueEnvelope },
) {
  const now = Date.now();
  const job =
    await env.DB.prepare(`UPDATE document_processing_jobs SET last_dispatch_attempt_at=?,dispatch_attempts=dispatch_attempts+1 WHERE id=?
 AND ((execution_engine='workflow' AND status IN ('queued','processing') AND ${eligiblePayment})
 OR (execution_engine='queue' AND status='queued' AND ?=1)) RETURNING execution_engine AS engine,execution_generation AS generation`)
      .bind(now, jobId, legacy ? 1 : 0)
      .first<{ engine: "queue" | "workflow"; generation: number }>();
  if (!job) {
    if (
      legacy &&
      (await env.DB.prepare(
        "SELECT id FROM document_processing_jobs WHERE id=? AND execution_engine='workflow' AND status='queued'",
      )
        .bind(jobId)
        .first())
    )
      throw new Error("document_payment_authorization_pending");
    return;
  }
  if (job.engine === "workflow") {
    if (!env.DOCUMENT_WORKFLOW)
      throw new Error("document_workflow_unavailable");
    const id = workflowInstanceId(jobId, job.generation);
    await env.DOCUMENT_WORKFLOW.createBatch([
      { id, params: { jobId, generation: job.generation } },
    ]);
  } else {
    if (!legacy || legacy.message.jobId !== jobId)
      throw new Error("document_queue_intent_missing");
    await enqueueDocumentMessage(legacy.queue, legacy.message);
  }
  await env.DB.prepare(`UPDATE document_processing_jobs SET first_dispatch_at=coalesce(first_dispatch_at,?),
 queue_enqueued_at=CASE WHEN execution_engine='queue' THEN ? ELSE queue_enqueued_at END,queue_enqueue_error=NULL
 WHERE id=? AND execution_generation=?`)
    .bind(Date.now(), Math.floor(Date.now() / 1000), jobId, job.generation)
    .run();
}

export async function reconcileDocumentExecutions(env: Env) {
  const jobs =
    await env.DB.prepare(`SELECT id, execution_generation AS generation FROM document_processing_jobs
    WHERE execution_engine='workflow' AND status IN ('queued','processing')
    AND (last_dispatch_attempt_at IS NULL OR last_dispatch_attempt_at < ?) AND ${eligiblePayment}
    ORDER BY last_dispatch_attempt_at LIMIT 25`)
      .bind(Date.now() - 60000)
      .all<{ id: string; generation: number }>();
  const binding = env.DOCUMENT_WORKFLOW;
  if (!binding) return;
  const attempts = await Promise.allSettled(
    jobs.results.map(async (job) => {
      await ensureDocumentExecution(env, job.id);
      const instance = await binding.get(
        workflowInstanceId(job.id, job.generation),
      );
      const state = await instance.status();
      if (["terminated", "errored", "complete"].includes(state.status)) {
        await failWorkflowExecution(env, job.id, job.generation);
      }
    }),
  );
  if (attempts.some((result) => result.status === "rejected"))
    throw new Error("document_dispatch_repair_pending");
}

import { getWorkerDb } from "@workers/shared/database";
import { finalizeJobPayment } from "@workers/shared/payment";

export const currentWorkflowDocument = `EXISTS (SELECT 1 FROM documents d WHERE d.id=document_processing_jobs.document_id AND d.patient_id=document_processing_jobs.patient_id AND d.status='processing' AND d.status_version=1 AND document_processing_jobs.id=(SELECT id FROM document_processing_jobs newer WHERE newer.document_id=d.id ORDER BY newer.queued_at DESC,newer.rowid DESC LIMIT 1))`;

export async function failWorkflowExecution(
  env: Env,
  jobId: string,
  generation: number,
  attempt?: number,
) {
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare(`UPDATE document_processing_jobs SET status='failed',last_error='document_processing_interrupted',
      reservation_until=NULL,next_retry_at=NULL,completed_at=?,updated_at=? WHERE id=? AND execution_engine='workflow'
      AND execution_generation=? AND status IN ('queued','processing') AND (? IS NULL OR (attempts=? AND ${currentWorkflowDocument}))`)
    .bind(now, now, jobId, generation, attempt ?? null, attempt ?? null)
    .run();
  const failed = await env.DB.prepare(
    "SELECT id FROM document_processing_jobs WHERE id=? AND execution_engine='workflow' AND execution_generation=? AND status='failed'",
  )
    .bind(jobId, generation)
    .first();
  if (failed)
    await finalizeJobPayment(
      getWorkerDb(env),
      jobId,
      "document_ingestion",
      false,
    );
}
