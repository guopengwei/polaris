import type { Env } from "@workers/shared/bindings";
import {
  createDocumentQueueMessage,
  enqueueDocumentMessage,
} from "@workers/shared/queues";
import { and, eq, like } from "drizzle-orm";
import { CREDITS_PER_DOCUMENT_UPLOAD } from "~/lib/constants/credits";
import { db } from "~/lib/database/db.server";
import {
  documentAuditEntries,
  documentProcessingJobs,
  documents,
  patientContextSnapshots,
} from "~/lib/database/schema";
import {
  resolveGeminiIngestStrategy,
  SUPPORTED_DOCUMENT_MIME_SET,
} from "~/lib/documents/ingest-strategy";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { formatTranslation } from "~/lib/i18n/format";
import type { LanguageCode } from "~/lib/i18n/types";
import {
  checkPaymentEligibility,
  PaymentRequiredError,
  processJobPayment,
  refundPaymentRecord,
} from "~/lib/services/payment-gate.server";
import { reportError, reportWarning } from "~/lib/utils/error-reporting.server";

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
  actorId: string;
  userRole?: string;
  file: File;
  env: Env;
  title?: string | null;
  documentType?: string | null;
  traceId?: string;
  language?: LanguageCode;
  uiLanguage?: LanguageCode;
};

export type UploadPatientDocumentResult = {
  documentId: string;
  warnings: string[];
};

export async function uploadPatientDocument({
  patientId,
  actorId,
  userRole,
  file,
  env,
  title,
  documentType,
  traceId,
  language,
  uiLanguage,
}: UploadPatientDocumentOptions): Promise<UploadPatientDocumentResult> {
  const resolvedTraceId = traceId ?? crypto.randomUUID();
  const resolvedLanguage: LanguageCode = isLanguageCode(language?.trim() ?? "")
    ? (language?.trim() as LanguageCode)
    : DEFAULT_LANGUAGE;
  const resolvedUiLanguage: LanguageCode = uiLanguage ?? resolvedLanguage;
  const uiCopy = getMergedDictionary(resolvedUiLanguage);
  const uploadMessages = uiCopy.dashboard.documents.upload.messages;
  const actionMessages = uiCopy.dashboard.documents.detail.actionMessages;
  const log = createDocumentUploadLogger(resolvedTraceId);
  log.info("begin_upload", {
    patientId,
    actorId,
    fileName: file.name,
    sizeBytes: file.size,
    mimeType: file.type,
    title,
    documentType,
  });

  validateFileBasics(file, uploadMessages);
  const ingestStrategy = resolveGeminiIngestStrategy(file.type || "");
  if (!ingestStrategy) {
    log.error("ingest_strategy_unresolvable", {
      fileType: file.type,
      fileName: file.name,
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
    warning: magicCheck.warning,
    error: magicCheck.error,
  });
  if (!magicCheck.valid) {
    log.warn("signature_invalid", { error: magicCheck.error });
    throw new DocumentStorageError(
      magicCheck.error ?? uploadMessages.unsupportedFileSignature,
      400,
    );
  }
  if (magicCheck.warning) {
    warnings.push(magicCheck.warning);
    log.warn("signature_warning", { warning: magicCheck.warning });
  }

  const resolvedUserRole =
    typeof userRole === "string" && userRole.trim()
      ? userRole.trim()
      : "patient";
  const serviceType = "document_ingestion" as const;
  const creditsRequired = CREDITS_PER_DOCUMENT_UPLOAD;

  const paymentEligibility = await checkPaymentEligibility(
    patientId,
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
  log.info("checksum_computed", { checksum });

  await assertNoDuplicate(patientId, checksum, uploadMessages);
  log.info("duplicate_check_passed", { patientId, checksum });

  const sanitizedName = sanitizeFilename(file.name || "document");
  const resolvedTitle = resolveTitle(
    title,
    sanitizedName,
    uiCopy.dashboard.documents.untitledDocument,
  );
  const resolvedDocumentType =
    normalizeOptionalField(documentType ?? file.type ?? null, 120) ?? null;
  log.info("metadata_resolved", {
    sanitizedName,
    resolvedTitle,
    resolvedDocumentType,
  });

  const documentId = crypto.randomUUID();
  const storageKey = buildStorageKey(patientId, sanitizedName, documentId);
  const now = new Date();
  const jobId = crypto.randomUUID();
  const queue = env.DOCUMENT_QUEUE;

  if (!queue) {
    log.error("queue_missing", { binding: "DOCUMENT_QUEUE" });
    throw new DocumentStorageError(
      actionMessages.documentQueueNotConfigured,
      503,
    );
  }

  try {
    const paymentResult = await processJobPayment(
      patientId,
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
      await env.R2.put(storageKey, fileBuffer, {
        httpMetadata: {
          contentType: file.type || "application/octet-stream",
          contentDisposition: buildContentDisposition(sanitizedName),
        },
        customMetadata: {
          filename: sanitizedName,
          uploadedBy: patientId,
        },
      });
      log.info("binary_persisted", { storageKey, sizeBytes: file.size });

      const cleanupBinary = async (reason: string) => {
        try {
          await env.R2.delete(storageKey);
          log.warn("binary_cleaned_up", { storageKey, reason });
        } catch (cleanupError) {
          reportWarning("Failed to cleanup orphaned document binary", {
            storageKey,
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
            sourceType: "upload",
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

      log.info("document_record_created", { documentId });
      log.info("processing_job_created", { jobId, documentId });
      log.info("audit_entry_recorded", { documentId });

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
        },
      });

      log.info("queue_enqueue_attempt", {
        jobId,
        documentId,
        messageTraceId: queueMessage.traceId,
      });

      try {
        await enqueueDocumentMessage(queue, queueMessage);
        log.info("queue_enqueue_succeeded", {
          jobId,
          documentId,
          messageTraceId: queueMessage.traceId,
        });
      } catch (error) {
        const failure =
          error instanceof Error ? error : new Error(String(error));
        log.error("queue_enqueue_failed", {
          jobId,
          documentId,
          messageTraceId: queueMessage.traceId,
          message: failure.message,
        });
        await markDocumentAsFailed(documentId, jobId, failure.message);
        await cleanupBinary("queue_enqueue_failed");
        throw new DocumentStorageError(uploadMessages.uploadFailed, 503);
      }

      log.info("upload_completed", {
        documentId,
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
  uiLanguage?: LanguageCode;
};

export async function updatePatientDocumentMetadata({
  patientId,
  documentId,
  actorId,
  title,
  documentType,
  uiLanguage,
}: UpdatePatientDocumentOptions) {
  const uiCopy = getMergedDictionary(uiLanguage ?? DEFAULT_LANGUAGE);
  const messages = uiCopy.dashboard.documents.detail.actionMessages;
  const normalizedTitle = normalizeOptionalField(title, 200);
  const normalizedType = normalizeOptionalField(documentType, 120);
  if (
    typeof normalizedTitle === "undefined" &&
    typeof normalizedType === "undefined"
  ) {
    throw new DocumentStorageError(messages.noMetadataChangesDetected, 400);
  }

  const now = new Date();
  const result = await db
    .update(documents)
    .set({
      ...(typeof normalizedTitle !== "undefined"
        ? { title: normalizedTitle }
        : null),
      ...(typeof normalizedType !== "undefined"
        ? {
            documentType: normalizedType,
          }
        : null),
      updatedAt: now,
    })
    .where(
      and(eq(documents.id, documentId), eq(documents.patientId, patientId)),
    )
    .returning();

  const updatedRecord = result.at(0);
  if (!updatedRecord) {
    throw new DocumentStorageError(messages.documentNotFound, 404);
  }

  const changeSummary = [
    typeof normalizedTitle !== "undefined"
      ? `title → ${normalizedTitle ?? "untitled"}`
      : null,
    typeof normalizedType !== "undefined"
      ? `type → ${normalizedType ?? "unspecified"}`
      : null,
  ]
    .filter(Boolean)
    .join(", ");

  await db.insert(documentAuditEntries).values({
    id: crypto.randomUUID(),
    documentId,
    action: "metadata_update",
    actorId,
    notes: changeSummary || "Metadata updated",
    createdAt: now,
  });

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

  await env.R2.delete(record.storageKey).catch((error) => {
    reportWarning("Failed to delete document binary from R2", {
      documentId,
      storageKey: record.storageKey,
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

  // For info level, use console in structured format
  // TODO: Replace with proper info-level logger when available
  const logContext = { operation: scope, ...(details ?? {}) };
  console.log(
    `[INFO] ${scope}:`,
    JSON.stringify({ event: eventName, ...logContext }),
  );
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
