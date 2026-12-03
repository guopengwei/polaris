import { getWorkerDb } from "@workers/shared/database";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import { and, eq } from "drizzle-orm";
import {
  documents,
  documentProcessingJobs as jobs,
} from "~/lib/database/schema";
import { createLogger } from "~/lib/observability/logger";
import { currentWorkflowDocument, eligiblePayment } from "./dispatch";
import { createRecoveredDocumentQueueMessage } from "./execution-message";
import { type DocumentWorkerEnv, processDocumentMessage } from "./index";

export async function reserveExecution(
  env: DocumentWorkerEnv,
  id: string,
  generation: number,
  capacityWaits = 0,
): Promise<"done" | "expired" | "reserved" | "waiting" | { waitMs: number }> {
  const now = Date.now();
  const limit = Number(env.DOC_WORKFLOW_CAPACITY ?? 2);
  const capacity = Number.isSafeInteger(limit) && limit >= 0 ? limit : 0;
  const owner = `id=? AND execution_generation=? AND execution_engine='workflow' AND extraction_policy IN ('visual-v1','native-pilot-v1') AND ${eligiblePayment}`;
  const job = await env.DB.prepare(
    `SELECT deadline_at AS deadline,status FROM document_processing_jobs WHERE ${owner}`,
  )
    .bind(id, generation)
    .first<{ deadline: number; status: string }>();
  if (!job || !["queued", "processing"].includes(job.status)) return "done";
  if (now >= job.deadline) return "expired";
  const reservation =
    await env.DB.prepare(`UPDATE document_processing_jobs SET reservation_until=deadline_at,
  next_retry_at=NULL WHERE ${owner} AND status IN ('queued','processing') AND deadline_at>?
  AND (reservation_until>? OR (SELECT count(*) FROM document_processing_jobs WHERE reservation_until>?)<?)
  RETURNING id`)
      .bind(id, generation, now, now, now, capacity)
      .first();
  if (reservation) return "reserved";
  const ceiling = Math.min(30_000, 5_000 * 2 ** Math.min(capacityWaits, 3));
  const waitMs = Math.min(
    job.deadline - now,
    Math.ceil(ceiling * (0.5 + Math.random() / 2)),
  );
  await env.DB.prepare(`UPDATE document_processing_jobs SET current_stage='waiting_capacity', next_retry_at=?,updated_at=?
 WHERE ${owner} AND status IN ('queued','processing')`)
    .bind(now + waitMs, Math.floor(now / 1000), id, generation)
    .run();
  return { waitMs };
}

export class ReservedAttemptFailure extends Error {
  constructor(
    readonly attempt: number,
    readonly failure: unknown,
  ) {
    super("document_attempt_failed", { cause: failure });
  }
}

export async function runReservedDocument(
  env: DocumentWorkerEnv,
  id: string,
  generation: number,
) {
  const now = Math.floor(Date.now() / 1000);
  // Only new uploads enter visual-v1. Their original status revision is zero.
  const claim = `SELECT j.id FROM document_processing_jobs j JOIN documents d ON d.id=j.document_id
 WHERE j.id=? AND j.execution_generation=? AND j.execution_engine='workflow' AND j.reservation_until>?
 AND ((j.status='queued' AND d.status='pending' AND d.status_version=0) OR (j.status='processing' AND d.status='processing' AND d.status_version=1)) AND j.patient_id=d.patient_id
 AND j.id=(SELECT id FROM document_processing_jobs WHERE document_id=d.id ORDER BY queued_at DESC,rowid DESC LIMIT 1)`;
  const claimed =
    await env.DB.prepare(`UPDATE document_processing_jobs SET status='processing',attempts=attempts+1,
 started_at=coalesce(started_at,?),updated_at=?,current_stage='content_ingestion' WHERE id IN (${claim}) RETURNING attempts`)
      .bind(now, now, id, generation, Date.now())
      .first<{ attempts: number }>();
  const db = getWorkerDb(env);
  const [row] = await db
    .select({ job: jobs, doc: documents })
    .from(jobs)
    .innerJoin(documents, eq(jobs.documentId, documents.id))
    .where(
      and(
        eq(jobs.id, id),
        eq(jobs.executionGeneration, generation),
        eq(jobs.executionEngine, "workflow"),
      ),
    )
    .limit(1);
  if (!row || !["queued", "processing"].includes(row.job.status)) return;
  if (claimed && claimed.attempts !== row.job.attempts) return;
  if (
    !claimed ||
    row.job.status !== "processing" ||
    row.doc.statusVersion !== 1 ||
    row.doc.status !== "processing" ||
    !row.job.deadlineAt ||
    row.job.deadlineAt.getTime() <= Date.now()
  )
    throw new Error("document_execution_expired");
  const message = createRecoveredDocumentQueueMessage({
    ...row.doc,
    jobId: id,
    documentId: row.doc.id,
    jobPriority: row.job.priority,
    traceId: row.job.traceId,
    payload: row.job.payload,
    documentMetadata: row.doc.metadata,
  });
  const logger = createLogger("document.workflow", { jobId: id });
  try {
    await processDocumentMessage(
      env,
      message,
      logger,
      createMetricsDispatcher({ dataset: env.METRICS, scope: "doc", logger }),
      0,
      {
        generation,
        attempt: row.job.attempts,
        deadline: row.job.deadlineAt.getTime(),
        nativePilot: row.job.extractionPolicy === "native-pilot-v1",
      },
    );
  } catch (error) {
    throw new ReservedAttemptFailure(row.job.attempts, error);
  }
}

import { providerDiagnostics } from "~/lib/gemini/provider-diagnostics";
import { isRetryable } from "./provider-budget";

export async function releaseForRetry(
  env: DocumentWorkerEnv,
  id: string,
  generation: number,
  attempt: number,
  error: unknown,
) {
  const diagnostic = providerDiagnostics(error, "", "document");
  if (!isRetryable(error) && !diagnostic.timeoutStage) return null;
  const delay = Math.max(1000, diagnostic.retryAfterMs ?? 5000);
  const next = Date.now() + delay;
  const changed =
    await env.DB.prepare(`UPDATE document_processing_jobs SET reservation_until=NULL,next_retry_at=?,updated_at=?
 WHERE id=? AND execution_generation=? AND execution_engine='workflow' AND status='processing' AND attempts=? AND ${currentWorkflowDocument} AND deadline_at>?
 RETURNING id`)
      .bind(
        next,
        Math.floor(Date.now() / 1000),
        id,
        generation,
        attempt,
        next + 1000,
      )
      .first();
  return changed ? delay : null;
}
