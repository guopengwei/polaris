import {
  createDocumentQueueMessage,
  enqueueDocumentMessage,
} from "@workers/shared/queues";
import { and, eq, inArray, sql } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import {
  documentAuditEntries,
  documentProcessingJobs,
  documents,
  jobPaymentRecords,
} from "~/lib/database/schema";
import { resolveGeminiIngestStrategy } from "~/lib/documents/ingest-strategy";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import type { LanguageCode } from "~/lib/i18n/types";

type DocumentPriority = (typeof documents.$inferSelect)["priority"];
type DocumentQueueEnv = {
  DOCUMENT_QUEUE?: Queue;
};

export class DocumentActionError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 400,
  ) {
    super(message);
    this.name = "DocumentActionError";
    Object.setPrototypeOf(this, new.target.prototype);
    if (typeof Error.captureStackTrace === "function") {
      Error.captureStackTrace(this, DocumentActionError);
    }
  }
}

async function getDocumentOrThrow(
  patientId: string,
  documentId: string,
  notFoundMessage: string,
) {
  const record = await db.query.documents.findFirst({
    where: and(
      eq(documents.id, documentId),
      eq(documents.patientId, patientId),
    ),
  });

  if (!record) {
    throw new DocumentActionError(notFoundMessage, 404);
  }

  return record;
}

export async function updateDocumentPriority(
  patientId: string,
  documentId: string,
  priority: DocumentPriority,
  actorId: string,
  uiLanguage: LanguageCode = DEFAULT_LANGUAGE,
) {
  const uiCopy = getMergedDictionary(uiLanguage);
  const messages = uiCopy.dashboard.documents.detail.actionMessages;
  const priorityLabel =
    uiCopy.common.priorities[
      priority as keyof typeof uiCopy.common.priorities
    ] ?? priority;
  const now = new Date();
  const document = await getDocumentOrThrow(
    patientId,
    documentId,
    messages.documentNotFound,
  );

  if (document.priority === priority) {
    throw new DocumentActionError(
      formatTranslation(messages.priorityAlreadySetTemplate, {
        priority: priorityLabel,
      }),
      400,
    );
  }

  const queuePriority = priority === "high" ? "high" : "standard";

  const persistenceStatements = [
    db
      .update(documents)
      .set({
        priority,
        updatedAt: now,
      })
      .where(
        and(eq(documents.id, documentId), eq(documents.patientId, patientId)),
      ),
    db
      .update(documentProcessingJobs)
      .set({
        priority: queuePriority,
        updatedAt: now,
      })
      .where(
        and(
          eq(documentProcessingJobs.documentId, documentId),
          eq(documentProcessingJobs.patientId, patientId),
          inArray(documentProcessingJobs.status, ["queued", "failed"]),
        ),
      ),
    db.insert(documentAuditEntries).values({
      id: crypto.randomUUID(),
      documentId,
      action: "priority_update",
      actorId,
      notes: formatTranslation(messages.priorityUpdatedTemplate, {
        priority: priorityLabel,
      }),
      createdAt: now,
    }),
  ] as const;
  for (const statement of persistenceStatements) await statement;
}

type RetryOptions = {
  readonly patientId: string;
  readonly documentId: string;
  readonly actorId: string;
  readonly env: DocumentQueueEnv;
  readonly languageOverride?: LanguageCode;
  readonly uiLanguage?: LanguageCode;
  readonly recoveryJobId?: string;
  readonly expectedRevision?: number;
  readonly dateConfirmationCommandId?: string;
};

export async function enqueueDocumentRetry({
  patientId,
  documentId,
  actorId,
  env,
  languageOverride,
  uiLanguage,
  recoveryJobId,
  expectedRevision,
  dateConfirmationCommandId,
}: RetryOptions) {
  const uiCopy = getMergedDictionary(uiLanguage ?? DEFAULT_LANGUAGE);
  const messages = uiCopy.dashboard.documents.detail.actionMessages;
  const traceId = crypto.randomUUID();
  const log = createDocumentRetryLogger(traceId);
  const queue = env.DOCUMENT_QUEUE;
  if (!queue) {
    log.error("queue_missing", { binding: "DOCUMENT_QUEUE" });
    throw new DocumentActionError(messages.documentQueueNotConfigured, 503);
  }

  const document = await getDocumentOrThrow(
    patientId,
    documentId,
    messages.documentNotFound,
  );
  if (!recoveryJobId && document.status === "failed") {
    const { getPatientActionDetails, retryPatientAction } = await import(
      "./patient-actions.server"
    );
    const details = await getPatientActionDetails(
      patientId,
      actorId,
      `document:${documentId}`,
    );
    await retryPatientAction({
      patientId,
      actorId,
      issueId: details.issue.id,
      expectedRevision: details.issue.revision,
      sourceFingerprint: details.issue.fingerprint,
      idempotencyKey: `document-recovery:${documentId}:${details.issue.revision}`,
      languageOverride,
    });
    return;
  }
  const retryLanguage =
    languageOverride ??
    (isLanguageCode(document.language) ? document.language : DEFAULT_LANGUAGE);
  log.info("document_loaded_for_retry", {
    priority: document.priority,
    status: document.status,
    language: retryLanguage,
  });
  const now = new Date();
  const jobId = recoveryJobId ?? crypto.randomUUID();

  const ingestStrategy = resolveGeminiIngestStrategy(
    document.contentType ?? "",
  );
  if (!ingestStrategy) {
    throw new DocumentActionError(
      messages.documentTypeCannotBeReprocessedAutomatically,
      400,
    );
  }

  // Claim the source revision before creating any dispatchable recovery job.
  if (dateConfirmationCommandId) {
    if (!recoveryJobId || expectedRevision === undefined)
      throw new DocumentActionError("invalid_date_confirmation", 422);
    const [claimed] = await db
      .update(documents)
      .set({
        status: "pending",
        statusVersion: sql`${documents.statusVersion} + 1`,
        lastResolutionCommandId: dateConfirmationCommandId,
        updatedAt: now,
      })
      .where(
        and(
          eq(documents.id, documentId),
          eq(documents.patientId, patientId),
          eq(documents.statusVersion, expectedRevision),
          eq(documents.status, "manual_review"),
        ),
      )
      .returning({ id: documents.id });
    if (!claimed) {
      const current = await getDocumentOrThrow(
        patientId,
        documentId,
        messages.documentNotFound,
      );
      if (
        current.lastResolutionCommandId !== dateConfirmationCommandId ||
        current.status === "archived"
      )
        throw new Response("stale_evidence", { status: 409 });
      if (current.status === "ready") return;
    }
  }

  await db
    .insert(documentProcessingJobs)
    .values({
      id: jobId,
      documentId,
      patientId,
      jobType: "ingest",
      status: "queued",
      priority: document.priority === "high" ? "high" : "standard",
      attempts: 0,
      maxAttempts: 5,
      lastError: null,
      traceId,
      payload: JSON.stringify({
        checksum: document.checksum,
        contentType: document.contentType,
        ingestStrategy,
      }),
      queuedAt: now,
      startedAt: null,
      completedAt: null,
      updatedAt: now,
    })
    .onConflictDoNothing();

  if (recoveryJobId) {
    await db
      .insert(jobPaymentRecords)
      .values({
        id: recoveryJobId,
        userId: patientId,
        serviceType: "document_ingestion",
        jobId,
        paymentStatus: "free_upgrade",
        creditsCharged: 0,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing();
    await db
      .update(documents)
      .set({
        status: "pending",
        statusVersion: sql`${documents.statusVersion} + 1`,
        updatedAt: now,
      })
      .where(
        and(
          eq(documents.id, documentId),
          eq(documents.patientId, patientId),
          eq(
            documents.statusVersion,
            expectedRevision ?? document.statusVersion,
          ),
          eq(documents.status, "failed"),
        ),
      );
  }

  if (languageOverride) {
    await db
      .update(documents)
      .set({
        language: retryLanguage,
        updatedAt: now,
      })
      .where(
        and(eq(documents.id, documentId), eq(documents.patientId, patientId)),
      );
  }

  await db.insert(documentAuditEntries).values({
    id: crypto.randomUUID(),
    documentId,
    action: "manual_retry_queued",
    actorId,
    notes: languageOverride
      ? `Manual retry requested from dashboard. (language: ${retryLanguage})`
      : "Manual retry requested from dashboard.",
    createdAt: now,
  });

  log.info("retry_job_persisted", { jobId });

  const message = createDocumentQueueMessage({
    jobId,
    documentId,
    patientId,
    storageKey: document.storageKey,
    checksum: document.checksum,
    checksumAlgorithm: "sha256",
    contentType: document.contentType,
    sizeBytes: document.sizeBytes,
    ingestStrategy,
    priority: document.priority,
    language: retryLanguage,
    traceId,
    metadata: {
      title: document.title,
      documentType: document.documentType,
      sourceType: document.sourceType,
    },
  });

  log.info("retry_enqueue_attempt", { jobId, messageTraceId: message.traceId });
  try {
    await enqueueDocumentMessage(queue, message);
    log.info("retry_enqueue_succeeded", {
      jobId,
      messageTraceId: message.traceId,
    });
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));

    await db
      .update(documentProcessingJobs)
      .set({
        status: recoveryJobId ? "queued" : "failed",
        lastError: recoveryJobId ? "queue_send_failed" : failure.message,
        updatedAt: new Date(),
      })
      .where(eq(documentProcessingJobs.id, jobId));

    log.error("retry_enqueue_failed", {
      jobId,
      messageTraceId: message.traceId,
      error: failure.message,
    });
    if (!recoveryJobId)
      throw new DocumentActionError(messages.requestFailed, 502);
  }
}

export type { DocumentQueueEnv };

function createDocumentRetryLogger(traceId: string) {
  const scope = "[documents.retry]";
  return {
    info(event: string, details?: Record<string, unknown>) {
      emitDocumentRetryLog("info", scope, traceId, event, details);
    },
    warn(event: string, details?: Record<string, unknown>) {
      emitDocumentRetryLog("warn", scope, traceId, event, details);
    },
    error(event: string, details?: Record<string, unknown>) {
      emitDocumentRetryLog("error", scope, traceId, event, details);
    },
  };
}

function emitDocumentRetryLog(
  level: "info" | "warn" | "error",
  scope: string,
  traceId: string,
  event: string,
  details?: Record<string, unknown>,
) {
  const payload = { traceId, event, ...(details ?? {}) };
  if (level === "warn") {
    console.warn(scope, payload);
    return;
  }
  if (level === "error") {
    console.error(scope, payload);
    return;
  }
  console.log(scope, payload);
}
