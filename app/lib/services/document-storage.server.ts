import { type Env, getR2Binding } from "@workers/shared/bindings";
import {
  createDocumentQueueMessage,
  enqueueDocumentMessage,
} from "@workers/shared/queues";
import { and, eq, isNull, like, notInArray } from "drizzle-orm";
import { isValidDateString } from "~/lib/clinical/date-utils";
import { CREDITS_PER_DOCUMENT_UPLOAD } from "~/lib/constants/credits";
import { db } from "~/lib/database/db.server";
import {
  biomarkerResults,
  documentAuditEntries,
  documentProcessingJobs,
  documentRecoveryBatches,
  documentRecoveryPages,
  documents,
  documentUploadAttempts,
  jobPaymentRecords,
  patientContextSnapshots,
  timelineEvents,
} from "~/lib/database/schema";
import { computeSha256Hex } from "~/lib/documents/chunking";
import {
  resolveGeminiIngestStrategy,
  SUPPORTED_DOCUMENT_MIME_SET,
} from "~/lib/documents/ingest-strategy";
import { serializeDocumentMetadata } from "~/lib/documents/metadata-contracts";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import type { LanguageCode } from "~/lib/i18n/types";
import { updatePatientContextSnapshot } from "~/lib/services/patient-context.server";
import {
  checkPaymentEligibility,
  PaymentRequiredError,
  processJobPayment,
  refundPaymentRecord,
} from "~/lib/services/payment-gate.server";
import { reportError, reportWarning } from "~/lib/utils/error-reporting.server";
import { logger } from "~/lib/utils/logger.server";

const MAX_DOCUMENT_SIZE_BYTES = 50 * 1024 * 1024; // 50MB

type FileSignature = {
  mime: string;
  signature: number[];
};

const FILE_SIGNATURES: FileSignature[] = [
  { mime: "application/pdf", signature: [0x25, 0x50, 0x44, 0x46] }, // %PDF
  { mime: "image/jpeg", signature: [0xff, 0xd8, 0xff] },
  {
    mime: "image/png",
    signature: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  },
];

export class DocumentStorageError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 400,
    public readonly metadata?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "DocumentStorageError";
  }
}

export type UploadPatientDocumentOptions = {
  patientId: string;
  billingUserId?: string;
  actorId: string | null;
  userRole?: string;
  file: File;
  env: Env;
  title?: string | null;
  documentType?: string | null;
  traceId?: string;
  idempotencyKey?: string | null;
  language?: LanguageCode;
  uiLanguage?: LanguageCode;
  sourceType?: "upload" | "patient_upload_link";
  sourceMetadata?: Record<string, unknown>;
};

export type UploadPatientDocumentResult = {
  documentId: string;
  warnings: string[];
};

export async function uploadPatientDocument({
  patientId,
  billingUserId,
  actorId,
  userRole,
  file,
  env,
  title,
  documentType,
  traceId,
  idempotencyKey,
  language,
  uiLanguage,
  sourceType,
  sourceMetadata,
}: UploadPatientDocumentOptions): Promise<UploadPatientDocumentResult> {
  const resolvedTraceId = traceId ?? crypto.randomUUID();
  const resolvedLanguage: LanguageCode = isLanguageCode(language?.trim() ?? "")
    ? (language?.trim() as LanguageCode)
    : DEFAULT_LANGUAGE;
  const resolvedUiLanguage: LanguageCode = uiLanguage ?? resolvedLanguage;
  const resolvedSourceType = sourceType ?? "upload";
  const resolvedSourceMetadata = sourceMetadata ?? {};
  const uiCopy = getMergedDictionary(resolvedUiLanguage);
  const uploadMessages = uiCopy.dashboard.documents.upload.messages;
  const actionMessages = uiCopy.dashboard.documents.detail.actionMessages;
  const log = createDocumentUploadLogger(resolvedTraceId);
  log.info("begin_upload", {
    sizeBytes: file.size,
    mimeType: file.type,
    hasTitle: Boolean(title?.trim()),
    hasDocumentType: Boolean(documentType?.trim()),
  });

  validateFileBasics(file, uploadMessages);
  const ingestStrategy = resolveGeminiIngestStrategy(file.type || "");
  if (!ingestStrategy) {
    log.error("ingest_strategy_unresolvable", {
      mimeType: file.type,
    });
    throw new DocumentStorageError(
      formatTranslation(uploadMessages.invalidTypeTemplate, {
        file: file.name,
      }),
      400,
    );
  }
  log.info("validated_basics", {
    sizeBytes: file.size,
    mimeType: file.type,
    ingestStrategy,
  });

  const warnings: string[] = [];
  const magicCheck = await validateFileSignature(file, uploadMessages);
  log.info("signature_check_completed", {
    valid: magicCheck.valid,
    hasWarning: Boolean(magicCheck.warning),
    hasError: Boolean(magicCheck.error),
  });
  if (!magicCheck.valid) {
    log.warn("signature_invalid");
    throw new DocumentStorageError(
      magicCheck.error ?? uploadMessages.unsupportedFileSignature,
      400,
    );
  }
  if (magicCheck.warning) {
    warnings.push(magicCheck.warning);
    log.warn("signature_warning");
  }

  const fileBuffer = await readFileBuffer(file);
  log.info("file_buffer_loaded", { byteLength: fileBuffer.byteLength });
  const checksum = await computeSha256Hex(fileBuffer);
  log.info("checksum_computed");

  const resolvedIdempotencyKey = resolveUploadIdempotencyKey({
    idempotencyKey,
    patientId,
    checksum,
  });
  const existingAttempt = await findUploadAttempt(
    patientId,
    resolvedIdempotencyKey,
  );
  if (existingAttempt?.documentId && existingAttempt.status !== "failed") {
    if (existingAttempt.jobId) {
      const [job] = await db
        .select({
          queueEnqueuedAt: documentProcessingJobs.queueEnqueuedAt,
        })
        .from(documentProcessingJobs)
        .where(eq(documentProcessingJobs.id, existingAttempt.jobId))
        .limit(1);
      if (job && !job.queueEnqueuedAt) {
        log.info("idempotent_upload_waiting_for_queue_retry", {
          documentId: existingAttempt.documentId,
          jobId: existingAttempt.jobId,
        });
        throw new DocumentStorageError(
          uploadMessages.uploadQueuedForRetry,
          202,
          {
            documentId: existingAttempt.documentId,
            jobId: existingAttempt.jobId,
          },
        );
      }
    }
    log.info("idempotent_upload_reused", {
      documentId: existingAttempt.documentId,
    });
    return { documentId: existingAttempt.documentId, warnings };
  }

  if (existingAttempt?.status === "failed" && existingAttempt.paymentRecordId) {
    try {
      await refundPaymentRecord(
        existingAttempt.paymentRecordId,
        "document_upload_retry_cleanup",
      );
    } catch (error) {
      reportWarning("Failed to settle prior upload payment before retry", {
        attemptId: existingAttempt.id,
        paymentRecordId: existingAttempt.paymentRecordId,
        error: getErrorMessage(error),
      });
      throw error;
    }
  }

  await assertNoDuplicate(patientId, checksum, uploadMessages);
  log.info("duplicate_check_passed");

  const resolvedUserRole =
    typeof userRole === "string" && userRole.trim()
      ? userRole.trim()
      : "patient";
  const payerUserId = billingUserId ?? patientId;
  const serviceType = "document_ingestion" as const;
  const creditsRequired = CREDITS_PER_DOCUMENT_UPLOAD;
  const paymentEligibility = await checkPaymentEligibility(
    payerUserId,
    resolvedUserRole,
    serviceType,
    creditsRequired,
  );
  if (!paymentEligibility.canProceed) {
    throw new PaymentRequiredError(
      paymentEligibility.reason,
      paymentEligibility.creditBalance,
      paymentEligibility.freeTrialRemaining,
    );
  }

  const sanitizedName = sanitizeFilename(file.name || "document");
  const resolvedTitle = resolveTitle(
    title,
    sanitizedName,
    uiCopy.dashboard.documents.untitledDocument,
  );
  const resolvedDocumentType =
    normalizeOptionalField(documentType ?? file.type ?? null, 120) ?? null;
  log.info("metadata_resolved", {
    titleProvided: Boolean(title?.trim()),
    documentTypeResolved: resolvedDocumentType,
  });

  const documentId = crypto.randomUUID();
  const storageKey = buildStorageKey(patientId, sanitizedName, documentId);
  const now = new Date();
  const jobId = crypto.randomUUID();
  const queue = env.DOCUMENT_QUEUE;
  const r2 = getR2Binding(env);
  const attemptId = existingAttempt?.id ?? crypto.randomUUID();

  if (!queue) {
    log.error("queue_missing", { binding: "DOCUMENT_QUEUE" });
    throw new DocumentStorageError(
      actionMessages.documentQueueNotConfigured,
      503,
    );
  }

  if (
    existingAttempt?.status === "failed" &&
    existingAttempt.storageKey &&
    !existingAttempt.documentId
  ) {
    try {
      await r2.delete(existingAttempt.storageKey);
      log.info("stale_binary_cleanup_succeeded", {
        attemptId: existingAttempt.id,
      });
    } catch (error) {
      reportWarning("Failed to cleanup stale upload binary before retry", {
        attemptId: existingAttempt.id,
        storageKey: existingAttempt.storageKey,
        error: getErrorMessage(error),
      });
      throw error;
    }
  }

  try {
    await initializeUploadAttempt({
      attemptId,
      existingAttemptId: existingAttempt?.id,
      patientId,
      billingUserId: billingUserId ?? null,
      actorId,
      idempotencyKey: resolvedIdempotencyKey,
      now,
    });

    const cleanupBinary = async (reason: string): Promise<boolean> => {
      try {
        await r2.delete(storageKey);
        log.warn("binary_cleaned_up", { reason });
        return true;
      } catch (cleanupError) {
        reportWarning("Failed to cleanup orphaned document binary", {
          traceId: resolvedTraceId,
          reason,
          error:
            cleanupError instanceof Error
              ? cleanupError.message
              : String(cleanupError),
        });
        return false;
      }
    };

    try {
      await r2.put(storageKey, fileBuffer, {
        httpMetadata: {
          contentType: file.type || "application/octet-stream",
          contentDisposition: buildContentDisposition(sanitizedName),
        },
        customMetadata: {
          filename: sanitizedName,
          uploadedBy: actorId === null ? "anonymous_upload_link" : patientId,
        },
      });
      log.info("binary_persisted", {
        sizeBytes: file.size,
        mimeType: file.type,
      });
    } catch (error) {
      const errorMessage = getErrorMessage(error);
      const binaryDeleted = await cleanupBinary("r2_put_failed");
      await safelyMarkUploadAttemptFailed(attemptId, errorMessage);
      if (!binaryDeleted) {
        try {
          await db
            .update(documentUploadAttempts)
            .set({
              checksum,
              storageKey,
              lastError: `${errorMessage}; r2_cleanup_pending`,
              updatedAt: new Date(),
            })
            .where(eq(documentUploadAttempts.id, attemptId));
        } catch (cleanupStateError) {
          reportWarning("Failed to record ambiguous R2 upload state", {
            attemptId,
            storageKey,
            error: getErrorMessage(cleanupStateError),
          });
        }
      }
      throw error;
    }

    try {
      await persistUploadCreationBatch({
        attemptId,
        documentId,
        jobId,
        patientId,
        actorId,
        title: resolvedTitle,
        documentType: resolvedDocumentType,
        sourceType: resolvedSourceType,
        storageKey,
        checksum,
        contentType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        language: resolvedLanguage,
        traceId: resolvedTraceId,
        ingestStrategy,
        sanitizedName,
        documentMetadata: serializeDocumentMetadata({
          originalFileName: file.name,
          sanitizedFileName: sanitizedName,
          warnings: warnings.length ? warnings : undefined,
          ...resolvedSourceMetadata,
        }),
        now,
      });
      log.info("document_record_created");
      log.info("processing_job_created", { jobId });
      log.info("audit_entry_recorded");
    } catch (error) {
      await compensatePersistedUploadFailure({
        attemptId,
        documentId,
        jobId,
        checksum,
        storageKey,
        paymentRecordId: null,
        failureStage: "persistence",
        errorMessage: getErrorMessage(error),
        cleanupBinary,
      });
      if (isDuplicateDocumentError(error)) {
        throw new DocumentStorageError(
          uploadMessages.duplicate.alreadyUploadedToast,
          409,
        );
      }
      throw error;
    }

    let paymentRecordId: string | null = null;
    try {
      const paymentResult = await processJobPayment(
        payerUserId,
        resolvedUserRole,
        jobId,
        serviceType,
        creditsRequired,
      );

      paymentRecordId = paymentResult.paymentRecordId;
      if (!paymentResult.canProceed) {
        throw new PaymentRequiredError(
          paymentResult.reason,
          paymentResult.creditBalance,
          paymentResult.freeTrialRemaining,
        );
      }

      if (paymentRecordId) {
        const attached = await db
          .update(documentUploadAttempts)
          .set({
            paymentRecordId,
            updatedAt: new Date(),
          })
          .where(eq(documentUploadAttempts.id, attemptId))
          .returning({ id: documentUploadAttempts.id });
        if (attached.length !== 1) {
          throw new Error(`document_upload_payment_attach_failed:${attemptId}`);
        }
      }
    } catch (error) {
      await compensatePersistedUploadFailure({
        attemptId,
        documentId,
        jobId,
        checksum,
        storageKey,
        paymentRecordId,
        failureStage: "payment",
        errorMessage: getErrorMessage(error),
        cleanupBinary,
      });
      throw error;
    }

    const queueMessage = createDocumentQueueMessage({
      jobId,
      documentId,
      patientId,
      storageKey,
      checksum,
      checksumAlgorithm: "sha256",
      contentType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      ingestStrategy,
      priority: "standard",
      language: resolvedLanguage,
      traceId: resolvedTraceId,
      metadata: {
        title: resolvedTitle,
        documentType: resolvedDocumentType,
        uploadedBy: actorId,
        sourceType: resolvedSourceType,
        ...resolvedSourceMetadata,
      },
    });

    log.info("queue_enqueue_attempt", {
      jobId,
      messageTraceId: queueMessage.traceId,
    });

    try {
      await enqueueDocumentMessage(queue, queueMessage);
      log.info("queue_enqueue_succeeded", {
        jobId,
        messageTraceId: queueMessage.traceId,
      });
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      log.error("queue_enqueue_failed", {
        jobId,
        messageTraceId: queueMessage.traceId,
        message: failure.message,
      });
      await db
        .update(documentProcessingJobs)
        .set({
          queueEnqueuedAt: null,
          queueEnqueueError: failure.message,
          updatedAt: new Date(),
        })
        .where(eq(documentProcessingJobs.id, jobId));
      await db
        .update(documentUploadAttempts)
        .set({
          status: "binary_stored",
          lastError: failure.message,
          updatedAt: new Date(),
        })
        .where(eq(documentUploadAttempts.id, attemptId));
      throw new DocumentStorageError(uploadMessages.uploadQueuedForRetry, 202);
    }

    await db
      .update(documentProcessingJobs)
      .set({
        queueEnqueuedAt: new Date(),
        queueEnqueueError: null,
        updatedAt: new Date(),
      })
      .where(eq(documentProcessingJobs.id, jobId));
    await db
      .update(documentUploadAttempts)
      .set({
        status: "queued",
        lastError: null,
        updatedAt: new Date(),
      })
      .where(eq(documentUploadAttempts.id, attemptId));

    log.info("upload_completed", {
      warnings: warnings.length,
    });
    return { documentId, warnings };
  } catch (error) {
    if (error instanceof Error && error.message === "insufficient_credits") {
      const latestEligibility = await checkPaymentEligibility(
        payerUserId,
        resolvedUserRole,
        serviceType,
        creditsRequired,
      );
      throw new PaymentRequiredError(
        latestEligibility.reason,
        latestEligibility.creditBalance,
        latestEligibility.freeTrialRemaining,
      );
    }
    throw error;
  }
}

export type UpdatePatientDocumentOptions = {
  patientId: string;
  documentId: string;
  actorId: string;
  title?: string | null;
  documentType?: string | null;
  documentDate?: string | null;
  uiLanguage?: LanguageCode;
};

export async function updatePatientDocumentMetadata({
  patientId,
  documentId,
  actorId,
  title,
  documentType,
  documentDate,
  uiLanguage,
}: UpdatePatientDocumentOptions) {
  const uiCopy = getMergedDictionary(uiLanguage ?? DEFAULT_LANGUAGE);
  const messages = uiCopy.dashboard.documents.detail.actionMessages;
  const normalizedTitle = normalizeOptionalField(title, 200);
  const normalizedType = normalizeOptionalField(documentType, 120);
  const normalizedDate = normalizeOptionalDateField(documentDate);
  if (normalizedDate === INVALID_DATE_VALUE) {
    throw new DocumentStorageError(
      uiCopy.validation.adminPatients.dateFormatYyyyMmDd,
      400,
    );
  }

  const existingRecord = await db.query.documents.findFirst({
    where: and(
      eq(documents.id, documentId),
      eq(documents.patientId, patientId),
    ),
  });

  if (!existingRecord) {
    throw new DocumentStorageError(messages.documentNotFound, 404);
  }

  const titleChanged =
    typeof normalizedTitle !== "undefined" &&
    normalizedTitle !== existingRecord.title;
  const typeChanged =
    typeof normalizedType !== "undefined" &&
    normalizedType !== existingRecord.documentType;
  const dateChanged =
    typeof normalizedDate !== "undefined" &&
    normalizedDate !== existingRecord.documentDate;
  const dateProvenanceConfirmed =
    typeof normalizedDate === "string" &&
    normalizedDate === existingRecord.documentDate &&
    (existingRecord.documentDateSource !== "manual" ||
      existingRecord.documentDateConfidence !== "high");
  const dateMetadataChanged = dateChanged || dateProvenanceConfirmed;

  if (!titleChanged && !typeChanged && !dateMetadataChanged) {
    throw new DocumentStorageError(messages.noMetadataChangesDetected, 400);
  }

  const now = new Date();
  const documentUpdateQuery = db
    .update(documents)
    .set({
      ...(titleChanged ? { title: normalizedTitle } : null),
      ...(typeChanged
        ? {
            documentType: normalizedType,
          }
        : null),
      ...(dateChanged ? { documentDate: normalizedDate } : null),
      ...(dateMetadataChanged
        ? {
            documentDateSource: normalizedDate ? "manual" : null,
            documentDateConfidence: normalizedDate ? "high" : null,
            documentDateNote: normalizedDate
              ? "User-confirmed document date"
              : null,
          }
        : null),
      updatedAt: now,
    })
    .where(
      and(eq(documents.id, documentId), eq(documents.patientId, patientId)),
    )
    .returning();

  const changeSummary = [
    titleChanged ? `title -> ${normalizedTitle ?? "untitled"}` : null,
    typeChanged ? `type -> ${normalizedType ?? "unspecified"}` : null,
    dateChanged ? `documentDate -> ${normalizedDate ?? "unset"}` : null,
    dateProvenanceConfirmed ? "documentDate provenance -> manual/high" : null,
  ]
    .filter(Boolean)
    .join(", ");

  const auditInsertQuery = db.insert(documentAuditEntries).values({
    id: crypto.randomUUID(),
    documentId,
    action: "metadata_update",
    actorId,
    notes: changeSummary || "Metadata updated",
    createdAt: now,
  });

  const preservedRowDateSources = ["entry_date", "title_date"];
  const updatedRows = dateMetadataChanged
    ? typeof normalizedDate === "string"
      ? (
          await db.batch([
            documentUpdateQuery,
            db
              .update(timelineEvents)
              .set({
                eventDate: normalizedDate,
                eventDateSource: "manual",
                eventDateConfidence: "high",
                eventDateNote: null,
                updatedAt: now,
              })
              .where(eq(timelineEvents.documentId, documentId)),
            db
              .update(biomarkerResults)
              .set({
                observedAt: normalizedDate,
                observedAtSource: "manual",
                observedAtConfidence: "high",
                observedAtNote: null,
                updatedAt: now,
              })
              .where(eq(biomarkerResults.documentId, documentId)),
            auditInsertQuery,
          ] as const)
        )[0]
      : (
          await db.batch([
            documentUpdateQuery,
            db
              .update(timelineEvents)
              .set({
                eventDateSource: "legacy_unknown",
                eventDateConfidence: "unknown",
                eventDateNote: null,
                updatedAt: now,
              })
              .where(
                and(
                  eq(timelineEvents.documentId, documentId),
                  notInArray(
                    timelineEvents.eventDateSource,
                    preservedRowDateSources,
                  ),
                ),
              ),
            db
              .update(biomarkerResults)
              .set({
                observedAtSource: "legacy_unknown",
                observedAtConfidence: "unknown",
                observedAtNote: null,
                updatedAt: now,
              })
              .where(
                and(
                  eq(biomarkerResults.documentId, documentId),
                  notInArray(
                    biomarkerResults.observedAtSource,
                    preservedRowDateSources,
                  ),
                ),
              ),
            auditInsertQuery,
          ] as const)
        )[0]
    : (await db.batch([documentUpdateQuery, auditInsertQuery] as const))[0];

  const updatedRecord = updatedRows.at(0);
  if (!updatedRecord) {
    throw new DocumentStorageError(messages.documentNotFound, 404);
  }

  if (dateMetadataChanged) {
    try {
      await updatePatientContextSnapshot(db, patientId);
    } catch (error) {
      logger.warn(
        "Failed to refresh patient context snapshot after document date update",
        {
          documentId,
          patientId,
          error: error instanceof Error ? error.message : String(error),
        },
      );
    }
  }

  return updatedRecord;
}

export type DeletePatientDocumentOptions = {
  patientId: string;
  documentId: string;
  env: Env;
  uiLanguage?: LanguageCode;
};

export async function deletePatientDocument({
  patientId,
  documentId,
  env,
  uiLanguage,
}: DeletePatientDocumentOptions) {
  const uiCopy = getMergedDictionary(uiLanguage ?? DEFAULT_LANGUAGE);
  const messages = uiCopy.dashboard.documents.detail.actionMessages;
  const record = await db.query.documents.findFirst({
    where: and(
      eq(documents.id, documentId),
      eq(documents.patientId, patientId),
    ),
  });

  if (!record) {
    throw new DocumentStorageError(messages.documentNotFound, 404);
  }

  const r2 = getR2Binding(env);
  const recoveryBatch = await db.query.documentRecoveryBatches.findFirst({
    where: and(
      eq(documentRecoveryBatches.patientId, patientId),
      eq(documentRecoveryBatches.recoveredDocumentId, record.id),
    ),
  });

  if (recoveryBatch) {
    const recoveryPages = await db
      .select({ storageKey: documentRecoveryPages.storageKey })
      .from(documentRecoveryPages)
      .where(eq(documentRecoveryPages.batchId, recoveryBatch.id));

    await Promise.all(
      recoveryPages.map((page) =>
        r2.delete(page.storageKey).catch((error) => {
          reportWarning("Failed to delete recovery source page from R2", {
            operation: "deletePatientDocument",
            storageKey: page.storageKey,
            documentId,
            error: error instanceof Error ? error.message : String(error),
          });
        }),
      ),
    );
  }

  await r2.delete(record.storageKey).catch((error) => {
    reportWarning("Failed to delete document binary from R2", {
      operation: "deletePatientDocument",
      error: error instanceof Error ? error.message : String(error),
    });
  });

  // Delete patient context snapshots that reference this document
  // The documentIds field is a JSON array stored as text, so we use LIKE to match
  await db
    .delete(patientContextSnapshots)
    .where(
      and(
        eq(patientContextSnapshots.patientId, patientId),
        like(patientContextSnapshots.documentIds, `%"${documentId}"%`),
      ),
    );

  await db
    .delete(documents)
    .where(
      and(eq(documents.id, documentId), eq(documents.patientId, patientId)),
    );
}

function createDocumentUploadLogger(traceId: string) {
  const scope = "[documents.upload]";
  return {
    info(event: string, details?: Record<string, unknown>) {
      emitDocumentUploadLog("info", scope, traceId, event, details);
    },
    warn(event: string, details?: Record<string, unknown>) {
      emitDocumentUploadLog("warn", scope, traceId, event, details);
    },
    error(event: string, details?: Record<string, unknown>) {
      emitDocumentUploadLog("error", scope, traceId, event, details);
    },
  };
}

function emitDocumentUploadLog(
  level: "info" | "warn" | "error",
  scope: string,
  traceId: string,
  eventName: string,
  details?: Record<string, unknown>,
) {
  const context = {
    traceId,
    event: eventName,
    operation: scope,
    ...(details ?? {}),
  };

  if (level === "error") {
    reportError(`${scope}: ${eventName}`, new Error(eventName), context);
    return;
  }

  if (level === "warn") {
    reportWarning(`${scope}: ${eventName}`, context);
    return;
  }

  logger.info(`${scope}: ${eventName}`, context);
}

function validateFileBasics(
  file: File,
  messages: ReturnType<
    typeof getMergedDictionary
  >["dashboard"]["documents"]["upload"]["messages"],
) {
  if (!file || file.size === 0) {
    throw new DocumentStorageError(messages.documentFileRequired, 400);
  }
  if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
    const maxSizeMb = Math.floor(MAX_DOCUMENT_SIZE_BYTES / (1024 * 1024));
    throw new DocumentStorageError(
      formatTranslation(messages.tooLargeTemplate, {
        file: file.name,
        size: maxSizeMb,
      }),
      400,
    );
  }
  if (!SUPPORTED_DOCUMENT_MIME_SET.has(file.type)) {
    throw new DocumentStorageError(
      formatTranslation(messages.invalidTypeTemplate, { file: file.name }),
      400,
    );
  }
}

async function validateFileSignature(
  file: File,
  messages: ReturnType<
    typeof getMergedDictionary
  >["dashboard"]["documents"]["upload"]["messages"],
): Promise<{ valid: boolean; warning?: string; error?: string }> {
  const maxLength = Math.max(
    ...FILE_SIGNATURES.map((sig) => sig.signature.length),
  );
  const buffer = new Uint8Array(await readFileBuffer(file)).subarray(
    0,
    maxLength + 4,
  );
  for (const sig of FILE_SIGNATURES) {
    let matches = true;
    for (let index = 0; index < sig.signature.length; index++) {
      if (buffer[index] !== sig.signature[index]) {
        matches = false;
        break;
      }
    }
    if (matches) {
      if (file.type === sig.mime) {
        return { valid: true };
      }
      return {
        valid: true,
        warning: formatTranslation(messages.mimeMismatchWarningTemplate, {
          detectedMime: sig.mime,
          declaredMime: file.type,
        }),
      };
    }
  }
  return {
    valid: false,
    error: messages.signatureNotRecognised,
  };
}

function getDocumentStorageD1Client(): D1Database {
  const client = (db as typeof db & { $client?: D1Database }).$client;
  if (!client) {
    throw new Error("document_storage_d1_client_unavailable");
  }
  return client;
}

function toSqlTimestamp(date: Date): number {
  return Math.floor(date.getTime() / 1000);
}

function getD1BatchRows<T>(results: D1Result[], index: number): T[] {
  return (results[index]?.results ?? []) as T[];
}

async function persistUploadCreationBatch(input: {
  attemptId: string;
  documentId: string;
  jobId: string;
  patientId: string;
  actorId: string | null;
  title: string;
  documentType: string | null;
  sourceType: "upload" | "patient_upload_link";
  storageKey: string;
  checksum: string;
  contentType: string;
  sizeBytes: number;
  language: LanguageCode;
  traceId: string;
  ingestStrategy: NonNullable<ReturnType<typeof resolveGeminiIngestStrategy>>;
  sanitizedName: string;
  documentMetadata: string;
  now: Date;
}): Promise<void> {
  const client = getDocumentStorageD1Client();
  const timestamp = toSqlTimestamp(input.now);
  const auditEntryId = crypto.randomUUID();
  const jobPayload = JSON.stringify({
    checksum: input.checksum,
    contentType: input.contentType,
    ingestStrategy: input.ingestStrategy,
  });

  // D1 rejects transaction control statements in Workers. Native batch makes
  // the document, queue job, audit entry, and upload-attempt linkage one
  // all-or-nothing persistence boundary.
  const results = await client.batch([
    client
      .prepare(`
        insert into documents (
          id,
          patient_id,
          title,
          document_type,
          source_type,
          storage_key,
          checksum,
          content_type,
          size_bytes,
          language,
          status,
          priority,
          version,
          uploaded_by,
          uploaded_at,
          archived_at,
          metadata,
          created_at,
          updated_at
        ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'standard', 1, ?, ?, null, ?, ?, ?)
        returning id
      `)
      .bind(
        input.documentId,
        input.patientId,
        input.title,
        input.documentType,
        input.sourceType,
        input.storageKey,
        input.checksum,
        input.contentType,
        input.sizeBytes,
        input.language,
        input.actorId,
        timestamp,
        input.documentMetadata,
        timestamp,
        timestamp,
      ),
    client
      .prepare(`
        insert into document_processing_jobs (
          id,
          document_id,
          patient_id,
          job_type,
          status,
          priority,
          attempts,
          max_attempts,
          last_error,
          trace_id,
          queue_enqueued_at,
          queue_enqueue_error,
          payload,
          queued_at,
          started_at,
          completed_at,
          updated_at
        ) values (?, ?, ?, 'ingest', 'queued', 'standard', 0, 5, null, ?, null, null, ?, ?, null, null, ?)
        returning id
      `)
      .bind(
        input.jobId,
        input.documentId,
        input.patientId,
        input.traceId,
        jobPayload,
        timestamp,
        timestamp,
      ),
    client
      .prepare(`
        insert into document_audit_entries (
          id,
          document_id,
          action,
          actor_id,
          notes,
          created_at
        ) values (?, ?, 'upload', ?, ?, ?)
        returning id
      `)
      .bind(
        auditEntryId,
        input.documentId,
        input.actorId,
        `Uploaded ${input.sanitizedName}`,
        timestamp,
      ),
    client
      .prepare(`
        update document_upload_attempts
        set
          document_id = ?,
          job_id = ?,
          checksum = ?,
          storage_key = ?,
          status = 'binary_stored',
          last_error = null,
          updated_at = ?
        where id = ?
          and patient_id = ?
          and status = 'initializing'
        returning id
      `)
      .bind(
        input.documentId,
        input.jobId,
        input.checksum,
        input.storageKey,
        timestamp,
        input.attemptId,
        input.patientId,
      ),
  ]);

  const expectedIds = [
    input.documentId,
    input.jobId,
    auditEntryId,
    input.attemptId,
  ];
  for (const [index, expectedId] of expectedIds.entries()) {
    const rows = getD1BatchRows<{ id: string }>(results, index);
    if (rows.length !== 1 || rows[0]?.id !== expectedId) {
      throw new Error(`document_upload_batch_incomplete:${index}`);
    }
  }
}

async function findUploadPaymentRecordId(
  jobId: string,
  knownPaymentRecordId: string | null,
): Promise<string | null> {
  if (knownPaymentRecordId) {
    return knownPaymentRecordId;
  }
  const paymentRecord = await db.query.jobPaymentRecords.findFirst({
    where: and(
      eq(jobPaymentRecords.jobId, jobId),
      eq(jobPaymentRecords.serviceType, "document_ingestion"),
    ),
    columns: { id: true },
  });
  return paymentRecord?.id ?? null;
}

async function compensatePersistedUploadFailure(input: {
  attemptId: string;
  documentId: string;
  jobId: string;
  checksum: string;
  storageKey: string;
  paymentRecordId: string | null;
  failureStage: "persistence" | "payment";
  errorMessage: string;
  cleanupBinary: (reason: string) => Promise<boolean>;
}): Promise<void> {
  let resolvedPaymentRecordId = input.paymentRecordId;
  let refundError: string | null = null;
  try {
    resolvedPaymentRecordId = await findUploadPaymentRecordId(
      input.jobId,
      resolvedPaymentRecordId,
    );
    if (resolvedPaymentRecordId) {
      await refundPaymentRecord(
        resolvedPaymentRecordId,
        `document_upload_aborted:${input.errorMessage}`,
      );
    }
  } catch (error) {
    refundError = getErrorMessage(error);
    reportWarning("Failed to refund aborted document upload payment", {
      attemptId: input.attemptId,
      documentId: input.documentId,
      jobId: input.jobId,
      paymentRecordId: resolvedPaymentRecordId,
      error: refundError,
    });
  }

  const client = getDocumentStorageD1Client();
  const timestamp = toSqlTimestamp(new Date());
  const terminalError = refundError
    ? `${input.errorMessage}; payment_refund_pending: ${refundError}`
    : input.errorMessage;

  try {
    const results = await client.batch([
      client
        .prepare(`
          delete from documents
          where id = ?
          returning id
        `)
        .bind(input.documentId),
      client
        .prepare(`
          update document_upload_attempts
          set
            document_id = null,
            job_id = null,
            checksum = null,
            storage_key = null,
            payment_record_id = ?,
            status = 'failed',
            last_error = ?,
            updated_at = ?
          where id = ?
            and (
              (document_id = ? and job_id = ?)
              or (
                document_id is null
                and job_id is null
                and status = 'initializing'
              )
              or (
                document_id is null
                and job_id is null
                and status = 'binary_stored'
                and storage_key = ?
                and checksum = ?
              )
            )
          returning id
        `)
        .bind(
          resolvedPaymentRecordId,
          terminalError,
          timestamp,
          input.attemptId,
          input.documentId,
          input.jobId,
          input.storageKey,
          input.checksum,
        ),
    ]);

    const deleted = getD1BatchRows<{ id: string }>(results, 0);
    if (deleted.length === 0) {
      const remainingDocument = await db.query.documents.findFirst({
        where: eq(documents.id, input.documentId),
        columns: { id: true },
      });
      if (remainingDocument) {
        throw new Error("document_upload_compensation_delete_incomplete");
      }
    }

    const binaryDeleted = await input.cleanupBinary(
      `${input.failureStage}_failure`,
    );
    if (!binaryDeleted) {
      try {
        await db
          .update(documentUploadAttempts)
          .set({
            checksum: input.checksum,
            storageKey: input.storageKey,
            lastError: `${terminalError}; r2_cleanup_pending`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(documentUploadAttempts.id, input.attemptId),
              eq(documentUploadAttempts.status, "failed"),
              isNull(documentUploadAttempts.documentId),
              isNull(documentUploadAttempts.jobId),
            ),
          );
      } catch (error) {
        reportWarning("Failed to record pending upload binary cleanup", {
          attemptId: input.attemptId,
          storageKey: input.storageKey,
          error: getErrorMessage(error),
        });
      }
    }
    return;
  } catch (error) {
    reportWarning("Failed to delete aborted document upload atomically", {
      attemptId: input.attemptId,
      documentId: input.documentId,
      jobId: input.jobId,
      storageKey: input.storageKey,
      error: getErrorMessage(error),
    });
  }

  // Fail closed when deletion itself is unavailable: retain the R2 object,
  // free the original checksum for a retry, cancel the job so the sweeper
  // cannot enqueue it, and keep all provenance linked for reconciliation.
  try {
    const retainedChecksum = await computeSha256Hex(
      new TextEncoder().encode(
        `failed-upload:${input.documentId}:${input.checksum}`,
      ),
    );
    const results = await client.batch([
      client
        .prepare(`
          update documents
          set
            checksum = ?,
            status = 'failed',
            status_version = status_version + 1,
            updated_at = ?
          where id = ?
          returning id
        `)
        .bind(retainedChecksum, timestamp, input.documentId),
      client
        .prepare(`
          update document_processing_jobs
          set
            status = 'canceled',
            last_error = ?,
            updated_at = ?
          where id = ?
          returning id
        `)
        .bind(terminalError, timestamp, input.jobId),
      client
        .prepare(`
          update document_upload_attempts
          set
            payment_record_id = ?,
            status = 'failed',
            last_error = ?,
            updated_at = ?
          where id = ?
            and document_id = ?
            and job_id = ?
          returning id
        `)
        .bind(
          resolvedPaymentRecordId,
          terminalError,
          timestamp,
          input.attemptId,
          input.documentId,
          input.jobId,
        ),
    ]);
    const retained = getD1BatchRows<{ id: string }>(results, 0);
    if (retained.length !== 1 || retained[0]?.id !== input.documentId) {
      throw new Error("document_upload_terminal_state_incomplete");
    }
    reportWarning("Retained aborted document upload for reconciliation", {
      attemptId: input.attemptId,
      documentId: input.documentId,
      jobId: input.jobId,
      storageKey: input.storageKey,
      paymentRecordId: resolvedPaymentRecordId,
    });
  } catch (error) {
    // Never delete R2 unless the referencing document was deleted first.
    reportError("Failed to retain aborted document upload safely", error, {
      operation: "document_upload_compensation",
      attemptId: input.attemptId,
      documentId: input.documentId,
      jobId: input.jobId,
      storageKey: input.storageKey,
    });
  }
}

async function assertNoDuplicate(
  patientId: string,
  checksum: string,
  messages: ReturnType<
    typeof getMergedDictionary
  >["dashboard"]["documents"]["upload"]["messages"],
) {
  const existing = await db.query.documents.findFirst({
    where: and(
      eq(documents.patientId, patientId),
      eq(documents.checksum, checksum),
    ),
    columns: { id: true },
  });
  if (existing) {
    throw new DocumentStorageError(
      messages.duplicate.alreadyUploadedToast,
      409,
      { existingDocumentId: existing.id },
    );
  }
}

function resolveUploadIdempotencyKey({
  idempotencyKey,
  patientId,
  checksum,
}: {
  idempotencyKey?: string | null;
  patientId: string;
  checksum: string;
}) {
  const explicitKey = normalizeOptionalField(idempotencyKey, 120);
  return explicitKey ?? `checksum:${patientId}:${checksum}`;
}

async function findUploadAttempt(patientId: string, idempotencyKey: string) {
  return db.query.documentUploadAttempts.findFirst({
    where: and(
      eq(documentUploadAttempts.patientId, patientId),
      eq(documentUploadAttempts.idempotencyKey, idempotencyKey),
    ),
  });
}

async function initializeUploadAttempt({
  attemptId,
  existingAttemptId,
  patientId,
  billingUserId,
  actorId,
  idempotencyKey,
  now,
}: {
  attemptId: string;
  existingAttemptId?: string;
  patientId: string;
  billingUserId: string | null;
  actorId: string | null;
  idempotencyKey: string;
  now: Date;
}) {
  if (existingAttemptId) {
    await db
      .update(documentUploadAttempts)
      .set({
        billingUserId,
        actorId,
        documentId: null,
        jobId: null,
        checksum: null,
        storageKey: null,
        paymentRecordId: null,
        status: "initializing",
        lastError: null,
        updatedAt: now,
      })
      .where(eq(documentUploadAttempts.id, existingAttemptId));
    return;
  }

  await db.insert(documentUploadAttempts).values({
    id: attemptId,
    patientId,
    billingUserId,
    actorId,
    idempotencyKey,
    documentId: null,
    jobId: null,
    checksum: null,
    storageKey: null,
    paymentRecordId: null,
    status: "initializing",
    lastError: null,
    createdAt: now,
    updatedAt: now,
  });
}

async function safelyMarkUploadAttemptFailed(
  attemptId: string,
  errorMessage: string,
) {
  try {
    const now = new Date();
    await db
      .update(documentUploadAttempts)
      .set({
        status: "failed",
        lastError: errorMessage,
        updatedAt: now,
      })
      .where(
        and(
          eq(documentUploadAttempts.id, attemptId),
          eq(documentUploadAttempts.status, "initializing"),
          isNull(documentUploadAttempts.documentId),
          isNull(documentUploadAttempts.jobId),
        ),
      );
  } catch (error) {
    reportWarning("Failed to mark document upload attempt failed", {
      attemptId,
      originalError: errorMessage,
      error: getErrorMessage(error),
    });
  }
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function isDuplicateDocumentError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const message = error.message.toLowerCase();
  const cause =
    error.cause instanceof Error
      ? error.cause.message.toLowerCase()
      : typeof error.cause === "string"
        ? error.cause.toLowerCase()
        : "";
  return (
    message.includes("documents_patient_checksum_unique") ||
    message.includes("patient_id, documents.checksum") ||
    cause.includes("documents_patient_checksum_unique") ||
    cause.includes("patient_id, documents.checksum")
  );
}

function sanitizeFilename(filename: string) {
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_")
    .substring(0, 255);
}

function resolveTitle(
  title: string | null | undefined,
  fallback: string,
  untitledFallback: string,
) {
  const candidate = title ?? "";
  const trimmed = candidate.trim();
  if (trimmed.length > 0) {
    return trimmed.slice(0, 200);
  }
  const withoutExtension = fallback.replace(/\.[^/.]+$/, "");
  return withoutExtension || untitledFallback;
}

function buildStorageKey(
  patientId: string,
  filename: string,
  documentId: string,
) {
  return `documents/${patientId}/${documentId}-${filename}`;
}

function buildContentDisposition(filename: string) {
  const escaped = filename.replace(/"/g, "'");
  return `attachment; filename="${escaped}"`;
}

function normalizeOptionalField(
  value: string | null | undefined,
  maxLength: number,
) {
  if (typeof value === "undefined") {
    return undefined;
  }
  if (value === null) {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  return trimmed.slice(0, maxLength);
}

const INVALID_DATE_VALUE = "__invalid_date__" as const;

function normalizeOptionalDateField(
  value: string | null | undefined,
): string | null | undefined | typeof INVALID_DATE_VALUE {
  if (typeof value === "undefined") {
    return undefined;
  }
  if (value === null) {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  if (!isValidDateString(trimmed)) {
    return INVALID_DATE_VALUE;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return INVALID_DATE_VALUE;
  }

  const [yearText, monthText, dayText] = trimmed.split("-");
  const year = Number.parseInt(yearText ?? "", 10);
  const month = Number.parseInt(monthText ?? "", 10);
  const day = Number.parseInt(dayText ?? "", 10);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return INVALID_DATE_VALUE;
  }
  return `${yearText}-${monthText}-${dayText}`;
}

async function readFileBuffer(file: File) {
  if (typeof file.arrayBuffer === "function") {
    try {
      return await file.arrayBuffer();
    } catch {
      // fall back to Response-based approach
    }
  }
  const response = new Response(file);
  return response.arrayBuffer();
}
