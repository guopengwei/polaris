import { type Env, getR2Binding } from "@workers/shared/bindings";
import {
  createDocumentRecoveryQueueMessage,
  enqueueDocumentMessage,
} from "@workers/shared/queues";
import { CREDITS_PER_DOCUMENT_UPLOAD } from "~/lib/constants/credits";
import { db } from "~/lib/database/db.server";
import {
  documentAuditEntries,
  documentProcessingJobs,
  documentRecoveryBatches,
  documentRecoveryPages,
  documents,
} from "~/lib/database/schema";
import { serializeDocumentMetadata } from "~/lib/documents/metadata-contracts";
import {
  assertRecoveredReportPageCount,
  isRecoveredReportImageMime,
  RECOVERED_REPORT_JOB_TYPE,
  RECOVERED_REPORT_SOURCE_TYPE,
  type RecoveredReportSourceType,
} from "~/lib/documents/recovery";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import type { LanguageCode } from "~/lib/i18n/types";
import {
  checkPaymentEligibility,
  PaymentRequiredError,
  processJobPayment,
  refundPaymentRecord,
} from "~/lib/services/payment-gate.server";

const MAX_RECOVERY_PAGE_SIZE_BYTES = 50 * 1024 * 1024;

export class DocumentRecoveryUploadError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 400,
    public readonly metadata?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "DocumentRecoveryUploadError";
  }
}

export type UploadRecoveredReportOptions = {
  patientId: string;
  billingUserId?: string;
  actorId: string | null;
  userRole?: string;
  env: Env;
  pages: File[];
  title?: string | null;
  language?: LanguageCode;
  uiLanguage?: LanguageCode;
  sourceType?: RecoveredReportSourceType;
  sourceMetadata?: Record<string, unknown>;
  traceId?: string;
};

export type UploadRecoveredReportResult = {
  documentId: string;
  batchId: string;
  warnings: string[];
};

export async function uploadRecoveredReport(
  options: UploadRecoveredReportOptions,
): Promise<UploadRecoveredReportResult> {
  const traceId = options.traceId ?? crypto.randomUUID();
  const language = options.language ?? DEFAULT_LANGUAGE;
  const sourceType = options.sourceType ?? "upload";
  const pages = options.pages;

  if (!assertRecoveredReportPageCount(pages.length)) {
    throw new DocumentRecoveryUploadError(
      "Multi-page reports must include 2 to 15 pages.",
      400,
    );
  }

  const preparedPages = await Promise.all(
    pages.map((file, index) => prepareRecoveryPage(file, index + 1)),
  );
  assertNoDuplicatePageChecksums(preparedPages);

  const payerUserId = options.billingUserId ?? options.patientId;
  const userRole = options.userRole ?? "patient";
  const eligibility = await checkPaymentEligibility(
    payerUserId,
    userRole,
    "document_ingestion",
    CREDITS_PER_DOCUMENT_UPLOAD,
  );
  if (!eligibility.canProceed) {
    throw new PaymentRequiredError(
      eligibility.reason,
      eligibility.creditBalance,
      eligibility.freeTrialRemaining,
    );
  }

  const documentId = crypto.randomUUID();
  const batchId = crypto.randomUUID();
  const jobId = crypto.randomUUID();
  const now = new Date();
  const r2 = getR2Binding(options.env);
  const queue = options.env.DOCUMENT_QUEUE;
  if (!queue) {
    throw new DocumentRecoveryUploadError(
      "Document queue is not configured.",
      503,
    );
  }

  const payment = await processJobPayment(
    payerUserId,
    userRole,
    jobId,
    "document_ingestion",
    CREDITS_PER_DOCUMENT_UPLOAD,
  );
  if (!payment.canProceed) {
    throw new PaymentRequiredError(
      payment.reason,
      payment.creditBalance,
      payment.freeTrialRemaining,
    );
  }

  const manifestStorageKey = `recovered-reports/${options.patientId}/${batchId}/manifest.json`;
  const storedKeys: string[] = [];
  try {
    for (const page of preparedPages) {
      const storageKey = page.storageKey(options.patientId, batchId);
      await r2.put(storageKey, page.buffer, {
        httpMetadata: { contentType: page.contentType },
        customMetadata: {
          recoveredDocumentId: documentId,
          recoveryBatchId: batchId,
          pageNumber: String(page.pageNumber),
        },
      });
      storedKeys.push(storageKey);
    }

    await r2.put(
      manifestStorageKey,
      JSON.stringify({
        type: "recovered_report_manifest",
        batchId,
        recoveredDocumentId: documentId,
        pageCount: preparedPages.length,
        pages: preparedPages.map((page) => ({
          pageNumber: page.pageNumber,
          originalFileName: page.originalFileName,
          checksum: page.checksum,
          contentType: page.contentType,
          sizeBytes: page.sizeBytes,
          storageKey: page.storageKey(options.patientId, batchId),
        })),
      }),
      {
        httpMetadata: { contentType: "application/json" },
      },
    );
    storedKeys.push(manifestStorageKey);

    const persistenceStatements = [
      db.insert(documents).values({
        id: documentId,
        patientId: options.patientId,
        title: resolveRecoveredTitle(options.title),
        documentType: "Recovered report",
        sourceType: RECOVERED_REPORT_SOURCE_TYPE,
        storageKey: manifestStorageKey,
        checksum: await hashText(
          preparedPages.map((page) => page.checksum).join(":"),
        ),
        contentType: "application/vnd.polaris.recovered-report",
        sizeBytes: preparedPages.reduce((sum, page) => sum + page.sizeBytes, 0),
        language,
        status: "pending",
        priority: "standard",
        version: 1,
        uploadedBy: options.actorId,
        uploadedAt: now,
        archivedAt: null,
        metadata: serializeDocumentMetadata({
          recoveryBatchId: batchId,
          pageCount: preparedPages.length,
          sourceType,
          ...(options.sourceMetadata ?? {}),
        }),
        createdAt: now,
        updatedAt: now,
      }),
      db.insert(documentProcessingJobs).values({
        id: jobId,
        documentId,
        patientId: options.patientId,
        jobType: RECOVERED_REPORT_JOB_TYPE,
        status: "queued",
        priority: "standard",
        attempts: 0,
        maxAttempts: 5,
        lastError: null,
        traceId,
        payload: JSON.stringify({ batchId, pageCount: preparedPages.length }),
        queuedAt: now,
        startedAt: null,
        completedAt: null,
        updatedAt: now,
      }),
      db.insert(documentRecoveryBatches).values({
        id: batchId,
        patientId: options.patientId,
        recoveredDocumentId: documentId,
        uploadedBy: options.actorId,
        sourceType,
        status: "queued",
        pageCount: preparedPages.length,
        language,
        priority: "standard",
        paymentRecordId: payment.paymentRecordId ?? null,
        lastError: null,
        recoveryMetadata: JSON.stringify({
          sourceMetadata: options.sourceMetadata ?? {},
        }),
        queuedAt: now,
        startedAt: null,
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      }),
      ...preparedPages.map((page) =>
        db.insert(documentRecoveryPages).values({
          id: crypto.randomUUID(),
          batchId,
          patientId: options.patientId,
          pageNumber: page.pageNumber,
          storageKey: page.storageKey(options.patientId, batchId),
          checksum: page.checksum,
          contentType: page.contentType,
          sizeBytes: page.sizeBytes,
          originalFileName: page.originalFileName,
          qualityMetadata: null,
          createdAt: now,
          updatedAt: now,
        }),
      ),
      db.insert(documentAuditEntries).values({
        id: crypto.randomUUID(),
        documentId,
        action: "recovered_report_upload",
        actorId: options.actorId,
        notes: `Uploaded recovered report with ${preparedPages.length} pages`,
        createdAt: now,
      }),
    ];
    for (const statement of persistenceStatements) {
      await statement;
    }

    const message = createDocumentRecoveryQueueMessage({
      jobId,
      batchId,
      recoveredDocumentId: documentId,
      patientId: options.patientId,
      pageCount: preparedPages.length,
      priority: "standard",
      language,
      traceId,
      metadata: { sourceType },
    });
    await enqueueDocumentMessage(queue, message);

    return { documentId, batchId, warnings: [] };
  } catch (error) {
    await Promise.all(
      storedKeys.map((key) => r2.delete(key).catch(() => undefined)),
    );
    if (payment.paymentRecordId) {
      await refundPaymentRecord(
        payment.paymentRecordId,
        "recovered_report_upload_failed",
      );
    }
    throw error;
  }
}

type PreparedRecoveryPage = {
  pageNumber: number;
  originalFileName: string;
  contentType: string;
  sizeBytes: number;
  checksum: string;
  buffer: Uint8Array;
  storageKey(patientId: string, batchId: string): string;
};

async function prepareRecoveryPage(
  file: File,
  pageNumber: number,
): Promise<PreparedRecoveryPage> {
  if (!isRecoveredReportImageMime(file.type)) {
    throw new DocumentRecoveryUploadError(
      `${file.name} is not a supported image page.`,
      400,
    );
  }
  if (file.size <= 0 || file.size > MAX_RECOVERY_PAGE_SIZE_BYTES) {
    throw new DocumentRecoveryUploadError(
      `${file.name} has an invalid size.`,
      400,
    );
  }
  const buffer = new Uint8Array(await readFileBuffer(file));
  assertImageSignature(file, buffer);
  const checksum = await hashBytes(buffer);
  const safeName = sanitizeFilename(file.name || `page-${pageNumber}.jpg`);
  return {
    pageNumber,
    originalFileName: file.name || safeName,
    contentType: file.type,
    sizeBytes: file.size,
    checksum,
    buffer,
    storageKey(patientId, batchId) {
      return `document-recovery/${patientId}/${batchId}/page-${String(
        pageNumber,
      ).padStart(2, "0")}-${safeName}`;
    },
  };
}

function assertNoDuplicatePageChecksums(pages: PreparedRecoveryPage[]) {
  const seen = new Set<string>();
  for (const page of pages) {
    if (seen.has(page.checksum)) {
      throw new DocumentRecoveryUploadError(
        `Page ${page.pageNumber} duplicates another page in this report.`,
        400,
      );
    }
    seen.add(page.checksum);
  }
}

function assertImageSignature(file: File, buffer: Uint8Array) {
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  if (file.type === "image/jpeg" && isJpeg) return;
  if (file.type === "image/png" && isPng) return;
  throw new DocumentRecoveryUploadError(
    `${file.name} does not match its declared image type.`,
    400,
  );
}

async function hashBytes(buffer: BufferSource) {
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function hashText(value: string) {
  const bytes = new TextEncoder().encode(value);
  return hashBytes(bytes);
}

function sanitizeFilename(filename: string) {
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_")
    .slice(0, 255);
}

function resolveRecoveredTitle(title: string | null | undefined) {
  const trimmed = title?.trim();
  return trimmed ? trimmed.slice(0, 200) : "Recovered report";
}

async function readFileBuffer(file: File) {
  if (typeof file.arrayBuffer === "function") {
    try {
      return await file.arrayBuffer();
    } catch {
      // Fall back to Response for jsdom/File polyfills used by tests.
    }
  }
  const response = new Response(file);
  return response.arrayBuffer();
}
