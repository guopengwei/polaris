import { type Env, getR2Binding } from "@workers/shared/bindings";
import {
  createDocumentRecoveryQueueMessage,
  enqueueDocumentMessage,
} from "@workers/shared/queues";
import { and, eq, sql } from "drizzle-orm";
import { CREDITS_PER_DOCUMENT_UPLOAD } from "~/lib/constants/credits";
import { db } from "~/lib/database/db.server";
import {
  documentRecoveryBatches,
  documentStageCandidates,
  documents,
  jobPaymentRecords,
} from "~/lib/database/schema";
import { serializeDocumentMetadata } from "~/lib/documents/metadata-contracts";
import {
  assertRecoveredReportPageCount,
  isRecoveredReportImageMime,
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
  const checksum = await hashText(
    preparedPages.map((page) => page.checksum).join(":"),
  );
  // Existing patient/checksum uniqueness is the receipt key. Scope replay to
  // the original principal and payer, including the exact public upload link.
  const readReceipt = async () => {
    const [receipt] = await db
      .select({ documentId: documents.id, batchId: documentRecoveryBatches.id })
      .from(documents)
      .innerJoin(
        documentRecoveryBatches,
        eq(documentRecoveryBatches.recoveredDocumentId, documents.id),
      )
      .innerJoin(
        jobPaymentRecords,
        eq(jobPaymentRecords.id, documentRecoveryBatches.paymentRecordId),
      )
      .where(
        and(
          eq(documents.patientId, options.patientId),
          eq(documents.checksum, checksum),
          eq(documentRecoveryBatches.sourceType, sourceType),
          eq(jobPaymentRecords.userId, payerUserId),
          sql`${documents.uploadedBy} IS ${options.actorId}`,
          sql`json_extract(${documents.metadata},'$.uploadLinkId') IS ${options.sourceMetadata?.uploadLinkId ?? null}`,
          sql`json_extract(${documents.metadata},'$.acceptedRecovery')=1`,
        ),
      )
      .limit(1);
    return receipt;
  };
  const prior = await readReceipt();
  if (prior) return { ...prior, warnings: [] };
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
    "recovery",
  );
  if (!payment.canProceed) {
    throw new PaymentRequiredError(
      payment.reason,
      payment.creditBalance,
      payment.freeTrialRemaining,
    );
  }

  const manifestStorageKey = `recovered-reports/${options.patientId}/${batchId}/manifest.json`;
  const inventory = preparedPages.map((page) => ({
    pageNumber: page.pageNumber,
    originalFileName: page.originalFileName,
    checksum: page.checksum,
    contentType: page.contentType,
    sizeBytes: page.sizeBytes,
    storageKey: page.storageKey(options.patientId, batchId),
  }));
  const keys = [
    manifestStorageKey,
    ...inventory.map((page) => page.storageKey),
  ];
  let committing = false;
  try {
    await db.insert(documentStageCandidates).values(
      keys.map((outputKey) => ({
        outputKey,
        documentId,
        patientId: options.patientId,
        cleanupAfter: new Date(Date.now() + 30 * 60_000),
      })),
    );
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
    }

    await r2.put(
      manifestStorageKey,
      JSON.stringify({
        type: "recovered_report_manifest",
        batchId,
        recoveredDocumentId: documentId,
        pageCount: preparedPages.length,
        pages: inventory,
      }),
      {
        httpMetadata: { contentType: "application/json" },
      },
    );
    committing = true;
    await db.insert(documents).values({
      id: documentId,
      patientId: options.patientId,
      title: resolveRecoveredTitle(options.title),
      documentType: "Recovered report",
      sourceType: RECOVERED_REPORT_SOURCE_TYPE,
      storageKey: manifestStorageKey,
      checksum,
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
        ...(options.sourceMetadata ?? {}),
        recoveryBatchId: batchId,
        pageCount: preparedPages.length,
        sourceType,
        acceptedRecovery: 1,
        intake: {
          version: 1,
          jobId,
          traceId,
          paymentId: payment.paymentRecordId,
          payer: payerUserId,
          pages: inventory,
          sourceMetadata: options.sourceMetadata ?? {},
        },
      }),
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    // Never clean up or compensate on a failed receipt read. Uncommitted
    // staging candidates and their reservation have independent sweepers.
    const receipt = committing ? await readReceipt() : undefined;
    if (receipt?.batchId === batchId)
      return { ...receipt, warnings: ["dispatch_pending"] };
    if (committing) {
      // Fence a delayed INSERT before compensating. A successful publication
      // removed these markers in its own statement; never unlink those keys.
      const fenced = await db
        .update(documentStageCandidates)
        .set({ cleanupAfter: new Date() })
        .where(eq(documentStageCandidates.documentId, documentId))
        .returning({ key: documentStageCandidates.outputKey });
      if (fenced.length !== keys.length) throw error;
    }
    if (payment.paymentRecordId)
      await refundPaymentRecord(
        payment.paymentRecordId,
        "recovered_report_upload_failed",
      );
    await Promise.all(keys.map((key) => r2.delete(key).catch(() => undefined)));
    if (receipt) return { ...receipt, warnings: [] };
    throw error;
  }

  try {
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
  } catch {
    return { documentId, batchId, warnings: ["dispatch_pending"] };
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
