import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
  documentInsights,
  documentProcessingJobs,
  documents,
  patientContextSnapshots,
} from "~/lib/database/schema";
import { serializePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";

type TestDb = DrizzleD1Database<typeof schema>;

export async function seedLineageSnapshot(
  db: TestDb,
  input: {
    snapshotId: string;
    patientId: string;
    contextHash: string;
    at: Date;
    summary: string;
    documentIds?: string[];
    sourceInsights?: Array<{
      documentId: string;
      documentInsightId: string;
      sourceJobId: string;
    }>;
  },
) {
  const documentIds = input.documentIds ?? [];
  await db.insert(patientContextSnapshots).values({
    id: input.snapshotId,
    patientId: input.patientId,
    snapshotLevel: "patient",
    schemaVersion: 1,
    summary: input.summary,
    documentIds: JSON.stringify(documentIds),
    documentCount: documentIds.length,
    inputHash: input.contextHash,
    metadata: serializePatientSnapshotMetadata({
      documentIds,
      sourceInsights:
        input.sourceInsights ?? (documentIds.length === 0 ? [] : undefined),
    }),
    tokenCount: null,
    generatedAt: input.at,
    lastAccessedAt: input.at,
    createdAt: input.at,
  });
}

export async function seedLineageDocumentWithInsights(
  db: TestDb,
  input: {
    patientId: string;
    documentId: string;
    olderInsightJobId: string;
    latestInsightJobId: string;
    at: Date;
    title?: string;
  },
) {
  await db.insert(documents).values({
    id: input.documentId,
    patientId: input.patientId,
    title: input.title ?? "Lineage source document",
    documentType: "clinical_note",
    sourceType: "upload",
    storageKey: `documents/${input.patientId}/${input.documentId}.pdf`,
    checksum: input.documentId.replaceAll("-", "").padEnd(64, "0").slice(0, 64),
    contentType: "application/pdf",
    sizeBytes: 128,
    language: "en",
    status: "ready",
    priority: "standard",
    version: 1,
    uploadedBy: input.patientId,
    uploadedAt: input.at,
    archivedAt: null,
    metadata: null,
    createdAt: input.at,
    updatedAt: input.at,
  });

  const olderAt = new Date(input.at.getTime() - 10_000);
  await db.insert(documentProcessingJobs).values([
    {
      id: input.olderInsightJobId,
      documentId: input.documentId,
      patientId: input.patientId,
      jobType: "extract",
      status: "completed",
      priority: "standard",
      attempts: 1,
      maxAttempts: 5,
      lastError: null,
      traceId: null,
      payload: null,
      result: null,
      queuedAt: olderAt,
      startedAt: olderAt,
      completedAt: olderAt,
      updatedAt: olderAt,
    },
    {
      id: input.latestInsightJobId,
      documentId: input.documentId,
      patientId: input.patientId,
      jobType: "extract",
      status: "completed",
      priority: "standard",
      attempts: 1,
      maxAttempts: 5,
      lastError: null,
      traceId: null,
      payload: null,
      result: null,
      queuedAt: input.at,
      startedAt: input.at,
      completedAt: input.at,
      updatedAt: input.at,
    },
  ]);

  await db.insert(documentInsights).values([
    {
      jobId: input.olderInsightJobId,
      documentId: input.documentId,
      patientId: input.patientId,
      summary: "Older insight",
      clinicalImplications: null,
      highlights: null,
      extractedText: null,
      markdown: null,
      extractionMethod: "test",
      extractionMetadata: null,
      insightMetadata: null,
      tokenCount: 10,
      reviewedAt: null,
      reviewedBy: null,
      createdAt: olderAt,
      updatedAt: olderAt,
    },
    {
      jobId: input.latestInsightJobId,
      documentId: input.documentId,
      patientId: input.patientId,
      summary: "Latest insight",
      clinicalImplications: null,
      highlights: null,
      extractedText: null,
      markdown: null,
      extractionMethod: "test",
      extractionMetadata: null,
      insightMetadata: null,
      tokenCount: 12,
      reviewedAt: null,
      reviewedBy: null,
      createdAt: input.at,
      updatedAt: input.at,
    },
  ]);
}
