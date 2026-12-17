import {
  createDocumentQueueMessage,
  createDocumentRecoveryQueueMessage,
  type DocumentQueueMessage,
} from "@workers/shared/queues";
import {
  type GeminiIngestStrategy,
  resolveGeminiIngestStrategy,
} from "~/lib/documents/ingest-strategy";

type StrandedDocumentJobRow = {
  jobId: string;
  documentId: string;
  patientId: string;
  jobPriority: "low" | "standard" | "high";
  traceId: string | null;
  payload: string | null;
  storageKey: string;
  checksum: string;
  contentType: string;
  sizeBytes: number;
  language: string;
  title: string | null;
  documentType: string | null;
  sourceType: string;
  uploadedBy: string | null;
  documentMetadata: string | null;
};

export function createRecoveredDocumentQueueMessage(
  row: StrandedDocumentJobRow,
): DocumentQueueMessage {
  const payload = parseJsonObject(row.payload);
  const contentType = getString(payload.contentType) ?? row.contentType;
  const ingestStrategy =
    getIngestStrategy(payload.ingestStrategy) ??
    resolveGeminiIngestStrategy(contentType);

  if (!ingestStrategy) {
    throw new Error(`Unsupported document content type: ${contentType}`);
  }

  const metadata = parseJsonObject(row.documentMetadata);
  if (row.title) metadata.title = row.title;
  if (row.documentType) metadata.documentType = row.documentType;
  if (row.uploadedBy) metadata.uploadedBy = row.uploadedBy;
  metadata.sourceType = row.sourceType;

  return createDocumentQueueMessage({
    jobId: row.jobId,
    documentId: row.documentId,
    patientId: row.patientId,
    storageKey: row.storageKey,
    checksum: getString(payload.checksum) ?? row.checksum,
    checksumAlgorithm: "sha256",
    contentType,
    sizeBytes: row.sizeBytes,
    ingestStrategy,
    priority: row.jobPriority === "high" ? "high" : "standard",
    language: row.language,
    traceId: row.traceId ?? crypto.randomUUID(),
    metadata,
  });
}

function parseJsonObject(value: string | null): Record<string, unknown> {
  if (!value) {
    return {};
  }

  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? { ...(parsed as Record<string, unknown>) }
      : {};
  } catch {
    return {};
  }
}

function getString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function getIngestStrategy(value: unknown): GeminiIngestStrategy | null {
  return value === "gemini_pdf" || value === "gemini_image" ? value : null;
}

export function createSweepQueueMessage(
  row: StrandedDocumentJobRow & { jobType: string },
) {
  if (row.jobType !== "recover_multipage_report")
    return createRecoveredDocumentQueueMessage(row);
  const payload = parseJsonObject(row.payload);
  if (
    typeof payload.batchId !== "string" ||
    typeof payload.pageCount !== "number"
  )
    throw new Error("invalid_recovery_receipt");
  return createDocumentRecoveryQueueMessage({
    jobId: row.jobId,
    batchId: payload.batchId,
    pageCount: payload.pageCount,
    recoveredDocumentId: row.documentId,
    patientId: row.patientId,
    language: row.language,
    priority: row.jobPriority === "high" ? "high" : "standard",
    traceId: row.traceId ?? undefined,
  });
}
