import { type Env, getR2Binding } from "@workers/shared/bindings";
import {
  createDocumentQueueMessage,
  enqueueDocumentMessage,
} from "@workers/shared/queues";
import { and, eq, like } from "drizzle-orm";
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
  patientContextSnapshots,
  timelineEvents,
} from "~/lib/database/schema";
import {
  resolveGeminiIngestStrategy,
  SUPPORTED_DOCUMENT_MIME_SET,
} from "~/lib/documents/ingest-strategy";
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
  actorId: string;
  userRole?: string;
  file: File;
  env: Env;
  title?: string | null;
  documentType?: string | null;
  traceId?: string;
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

  const fileBuffer = await readFileBuffer(file);
  log.info("file_buffer_loaded", { byteLength: fileBuffer.byteLength });
  const checksum = await hashSha256Hex(fileBuffer);
  log.info("checksum_computed");

  await assertNoDuplicate(patientId, checksum, uploadMessages);
  log.info("duplicate_check_passed");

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

  if (!queue) {
    log.error("queue_missing", { binding: "DOCUMENT_QUEUE" });
    throw new DocumentStorageError(
      actionMessages.documentQueueNotConfigured,
      503,
    );
  }

  try {
    const paymentResult = await processJobPayment(
      payerUserId,
      resolvedUserRole,
      jobId,
      serviceType,
      creditsRequired,
    );

    if (!paymentResult.canProceed) {
      throw new PaymentRequiredError(
        paymentResult.reason,
        paymentResult.creditBalance,
        paymentResult.freeTrialRemaining,
      );
    }

    // Anything after payment reservation must refund on error.
    const paymentRecordId = paymentResult.paymentRecordId;

    try {
      await r2.put(storageKey, fileBuffer, {
        httpMetadata: {
          contentType: file.type || "application/octet-stream",
          contentDisposition: buildContentDisposition(sanitizedName),
        },
        customMetadata: {
          filename: sanitizedName,
          uploadedBy: patientId,
        },
      });
      log.info("binary_persisted", {
        sizeBytes: file.size,
        mimeType: file.type,
      });

      const cleanupBinary = async (reason: string) => {
        try {
          await r2.delete(storageKey);
          log.warn("binary_cleaned_up", { reason });
        } catch (cleanupError) {
          reportWarning("Failed to cleanup orphaned document binary", {
            traceId: resolvedTraceId,
            reason,
            error:
              cleanupError instanceof Error
                ? cleanupError.message
                : String(cleanupError),
          });
        }
      };

      // Use D1 batch API instead of transactions (D1 doesn't support SQL BEGIN/COMMIT)
      try {
        await db.batch([
          db.insert(documents).values({
            id: documentId,
            patientId,
            title: resolvedTitle,
            documentType: resolvedDocumentType,
            sourceType: resolvedSourceType,
            storageKey,
            checksum,
            contentType: file.type || "application/octet-stream",
            sizeBytes: file.size,
            language: resolvedLanguage,
            status: "pending",
            priority: "standard",
            version: 1,
            uploadedBy: actorId,
            uploadedAt: now,
            archivedAt: null,
            metadata: JSON.stringify({
              originalFileName: file.name,
              sanitizedFileName: sanitizedName,
              warnings: warnings.length ? warnings : undefined,
              ...resolvedSourceMetadata,
            }),
            createdAt: now,
            updatedAt: now,
          }),
          db.insert(documentProcessingJobs).values({
            id: jobId,
            documentId,
            patientId,
            jobType: "ingest",
            status: "queued",
            priority: "standard",
            attempts: 0,
            maxAttempts: 5,
            lastError: null,
            traceId: resolvedTraceId,
            payload: JSON.stringify({
              checksum,
              contentType: file.type || "application/octet-stream",
              ingestStrategy,
            }),
            queuedAt: now,
            startedAt: null,
            completedAt: null,
            updatedAt: now,
          }),
          db.insert(documentAuditEntries).values({
            id: crypto.randomUUID(),
            documentId,
            action: "upload",
            actorId,
            notes: `Uploaded ${sanitizedName}`,
            createdAt: now,
          }),
        ]);
      } catch (error) {
        if (isDuplicateDocumentError(error)) {
          await cleanupBinary("duplicate_detected");
          throw new DocumentStorageError(
            uploadMessages.duplicate.alreadyUploadedToast,
            409,
          );
        }
        await cleanupBinary("db_error");
        throw error;
      }

      log.info("document_record_created");
      log.info("processing_job_created", { jobId });
      log.info("audit_entry_recorded");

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
        const failure =
          error instanceof Error ? error : new Error(String(error));
        log.error("queue_enqueue_failed", {
          jobId,
          messageTraceId: queueMessage.traceId,
          message: failure.message,
        });
        await markDocumentAsFailed(documentId, jobId, failure.message);
        await cleanupBinary("queue_enqueue_failed");
        throw new DocumentStorageError(uploadMessages.uploadFailed, 503);
      }

      log.info("upload_completed", {
        warnings: warnings.length,
      });
      return { documentId, warnings };
    } catch (error) {
      if (paymentRecordId) {
        await refundPaymentRecord(
          paymentRecordId,
          "document_ingestion_upload_failed",
        );
      }
      throw error;
    }
  } catch (error) {
    if (error instanceof Error && error.message === "insufficient_credits") {
      const latestEligibility = await checkPaymentEligibility(
        patientId,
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

  if (!titleChanged && !typeChanged && !dateChanged) {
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

  const updatedRows =
    dateChanged && typeof normalizedDate === "string"
      ? (
          await db.batch([
            documentUpdateQuery,
            db
              .update(timelineEvents)
              .set({
                eventDate: normalizedDate,
                updatedAt: now,
              })
              .where(eq(timelineEvents.documentId, documentId)),
            db
              .update(biomarkerResults)
              .set({
                observedAt: normalizedDate,
                updatedAt: now,
              })
              .where(eq(biomarkerResults.documentId, documentId)),
            auditInsertQuery,
          ] as const)
        )[0]
      : (await db.batch([documentUpdateQuery, auditInsertQuery] as const))[0];

  const updatedRecord = updatedRows.at(0);
  if (!updatedRecord) {
    throw new DocumentStorageError(messages.documentNotFound, 404);
  }

  if (dateChanged && typeof normalizedDate === "string") {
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

async function markDocumentAsFailed(
  documentId: string,
  jobId: string,
  error: string,
) {
  const now = new Date();
  await db
    .update(documentProcessingJobs)
    .set({ status: "failed", lastError: error, updatedAt: now })
    .where(eq(documentProcessingJobs.id, jobId));
  await db
    .update(documents)
    .set({ status: "failed", updatedAt: now })
    .where(eq(documents.id, documentId));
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

async function hashSha256Hex(buffer: ArrayBuffer) {
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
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
