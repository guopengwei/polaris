import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import {
  documentAnnotations,
  documentAuditEntries,
  documentEntities,
  documentInsights,
  documentProcessingJobs,
  documentRecoveryBatches,
  documents,
} from "~/lib/database/schema";
import type {
  DocumentJobStatus,
  DocumentStatus,
  DocumentsQueryOptions,
  PatientDocumentSummary,
} from "./types";
import {
  normalizeClinicalImplications,
  safeParseJson,
  toIsoString,
} from "./utils";

function reduceLatestJobs(
  rows: Array<{
    id: string;
    documentId: string;
    status: DocumentJobStatus;
    currentStage: string | null;
    queuedAt: Date | number | string | null;
    completedAt: Date | number | string | null;
    attempts: number;
    lastError: string | null;
  }>,
) {
  const map = new Map<string, PatientDocumentSummary["latestJob"]>();
  for (const row of rows) {
    if (map.has(row.documentId)) {
      continue;
    }
    map.set(row.documentId, {
      id: row.id,
      status: row.status,
      currentStage: row.currentStage,
      queuedAt: toIsoString(row.queuedAt) ?? new Date().toISOString(),
      completedAt: toIsoString(row.completedAt),
      attempts: row.attempts,
      lastError: row.lastError,
    });
  }
  return map;
}

function reduceInsights(
  rows: Array<{
    documentId: string;
    summary: string | null;
    highlights: string | null;
    tokenCount: number | null;
    updatedAt?: Date | string | number | null;
  }>,
) {
  const map = new Map<string, PatientDocumentSummary["insight"]>();
  for (const row of rows) {
    if (map.has(row.documentId)) {
      continue;
    }
    map.set(row.documentId, {
      summary: row.summary,
      highlights: safeParseJson<string[]>(row.highlights) ?? [],
      tokenCount: row.tokenCount,
    });
  }
  return map;
}

export async function getPatientDocuments(
  patientId: string,
  { limit = 50, status }: DocumentsQueryOptions = {},
): Promise<PatientDocumentSummary[]> {
  const baseWhere = eq(documents.patientId, patientId);
  const where = status
    ? and(baseWhere, eq(documents.status, status))
    : baseWhere;

  const rows = await db.query.documents.findMany({
    where,
    orderBy: (document, { desc: orderDesc }) => [
      orderDesc(document.uploadedAt),
      orderDesc(document.createdAt),
    ],
    limit,
  });

  if (rows.length === 0) {
    return [];
  }

  const documentIds = rows.map((row) => row.id);

  const [jobRows, insightRows, recoveryBatchRows] = await Promise.all([
    db
      .select({
        id: documentProcessingJobs.id,
        documentId: documentProcessingJobs.documentId,
        status: documentProcessingJobs.status,
        currentStage: documentProcessingJobs.currentStage,
        queuedAt: documentProcessingJobs.queuedAt,
        completedAt: documentProcessingJobs.completedAt,
        attempts: documentProcessingJobs.attempts,
        lastError: documentProcessingJobs.lastError,
      })
      .from(documentProcessingJobs)
      .where(inArray(documentProcessingJobs.documentId, documentIds))
      .orderBy(desc(documentProcessingJobs.queuedAt)),
    db
      .select({
        documentId: documentInsights.documentId,
        summary: documentInsights.summary,
        highlights: documentInsights.highlights,
        tokenCount: documentInsights.tokenCount,
      })
      .from(documentInsights)
      .where(inArray(documentInsights.documentId, documentIds))
      .orderBy(desc(documentInsights.updatedAt)),
    db
      .select({
        recoveredDocumentId: documentRecoveryBatches.recoveredDocumentId,
        pageCount: documentRecoveryBatches.pageCount,
      })
      .from(documentRecoveryBatches)
      .where(inArray(documentRecoveryBatches.recoveredDocumentId, documentIds)),
  ]);

  const latestJobMap = reduceLatestJobs(jobRows);
  const insightMap = reduceInsights(insightRows);
  const recoveryBatchByDocumentId = new Map(
    recoveryBatchRows.map((row) => [row.recoveredDocumentId, row]),
  );

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    documentType: row.documentType,
    documentDate: row.documentDate ?? null,
    sourceType: row.sourceType,
    pageCount: recoveryBatchByDocumentId.get(row.id)?.pageCount ?? null,
    status: row.status,
    priority: row.priority,
    uploadedAt:
      toIsoString(row.uploadedAt) ?? new Date(row.createdAt).toISOString(),
    storageKey: row.storageKey,
    checksum: row.checksum,
    latestJob: latestJobMap.get(row.id),
    insight: insightMap.get(row.id),
  }));
}

export async function getPatientDocumentDetail(
  patientId: string,
  documentId: string,
) {
  const document = await db.query.documents.findFirst({
    where: and(
      eq(documents.id, documentId),
      eq(documents.patientId, patientId),
    ),
  });

  if (!document) {
    return null;
  }

  const [jobs, insightRows, auditTrail, entities, annotations] =
    await Promise.all([
      db
        .select({
          id: documentProcessingJobs.id,
          status: documentProcessingJobs.status,
          currentStage: documentProcessingJobs.currentStage,
          jobType: documentProcessingJobs.jobType,
          priority: documentProcessingJobs.priority,
          queuedAt: documentProcessingJobs.queuedAt,
          startedAt: documentProcessingJobs.startedAt,
          completedAt: documentProcessingJobs.completedAt,
          attempts: documentProcessingJobs.attempts,
          lastError: documentProcessingJobs.lastError,
        })
        .from(documentProcessingJobs)
        .where(
          and(
            eq(documentProcessingJobs.documentId, documentId),
            eq(documentProcessingJobs.patientId, patientId),
          ),
        )
        .orderBy(desc(documentProcessingJobs.queuedAt)),
      db
        .select({
          documentId: documentInsights.documentId,
          summary: documentInsights.summary,
          clinicalImplications: documentInsights.clinicalImplications,
          highlights: documentInsights.highlights,
          tokenCount: documentInsights.tokenCount,
          extractedText: documentInsights.extractedText,
          markdown: documentInsights.markdown,
          extractionMethod: documentInsights.extractionMethod,
          extractionMetadata: documentInsights.extractionMetadata,
          insightMetadata: documentInsights.insightMetadata,
          reviewedAt: documentInsights.reviewedAt,
          reviewedBy: documentInsights.reviewedBy,
          createdAt: documentInsights.createdAt,
          updatedAt: documentInsights.updatedAt,
        })
        .from(documentInsights)
        .where(eq(documentInsights.documentId, documentId))
        .orderBy(desc(documentInsights.updatedAt))
        .limit(1),
      db.query.documentAuditEntries.findMany({
        where: eq(documentAuditEntries.documentId, documentId),
        orderBy: (entry, { desc: orderDesc }) => [orderDesc(entry.createdAt)],
      }),
      db.query.documentEntities.findMany({
        where: eq(documentEntities.documentId, documentId),
      }),
      db
        .select({
          id: documentAnnotations.id,
          excerpt: documentAnnotations.excerpt,
          body: documentAnnotations.body,
          authorId: documentAnnotations.authorId,
          createdAt: documentAnnotations.createdAt,
          updatedAt: documentAnnotations.updatedAt,
        })
        .from(documentAnnotations)
        .where(eq(documentAnnotations.documentId, documentId))
        .orderBy(desc(documentAnnotations.createdAt)),
    ]);

  const insight = insightRows.at(0);
  const insightHighlights = insight?.highlights
    ? (safeParseJson<string[]>(insight.highlights) ?? [])
    : [];
  const extractionMetadata = insight?.extractionMetadata
    ? (safeParseJson<Record<string, unknown>>(insight.extractionMetadata) ??
      null)
    : null;
  const insightMetadata = insight?.insightMetadata
    ? (safeParseJson<Record<string, unknown>>(insight.insightMetadata) ?? null)
    : null;
  const clinicalImplications =
    normalizeClinicalImplications(insight?.clinicalImplications) ??
    normalizeClinicalImplications(
      typeof insightMetadata?.clinicalImplications === "string"
        ? insightMetadata.clinicalImplications
        : null,
    );

  const normalizedDocument = {
    ...document,
    uploadedAt: toIsoString(document.uploadedAt),
    archivedAt: toIsoString(document.archivedAt),
    createdAt: toIsoString(document.createdAt),
    updatedAt: toIsoString(document.updatedAt),
  };

  return {
    document: normalizedDocument,
    jobs: jobs.map((job) => ({
      ...job,
      queuedAt: toIsoString(job.queuedAt),
      startedAt: toIsoString(job.startedAt),
      completedAt: toIsoString(job.completedAt),
    })),
    insight: insight
      ? {
          documentId: insight.documentId,
          summary: insight.summary,
          highlights: insightHighlights,
          tokenCount: insight.tokenCount,
          extractedText: insight.extractedText,
          markdown: insight.markdown,
          extractionMethod: insight.extractionMethod,
          extractionMetadata,
          insightMetadata,
          clinicalImplications,
          reviewedAt: toIsoString(insight.reviewedAt),
          reviewedBy: insight.reviewedBy,
          createdAt: toIsoString(insight.createdAt),
          updatedAt: toIsoString(insight.updatedAt),
        }
      : null,
    auditTrail: auditTrail.map((entry) => ({
      ...entry,
      createdAt: toIsoString(entry.createdAt),
    })),
    entities: entities.map((entity) => ({
      ...entity,
      createdAt: toIsoString(entity.createdAt),
      updatedAt: toIsoString(entity.updatedAt),
    })),
    annotations: annotations.map((annotation) => ({
      id: annotation.id,
      excerpt: annotation.excerpt,
      body: annotation.body,
      authorId: annotation.authorId,
      createdAt: toIsoString(annotation.createdAt) ?? new Date().toISOString(),
      updatedAt: toIsoString(annotation.updatedAt) ?? new Date().toISOString(),
    })),
  };
}

export async function getDocumentStatusSummary(patientId: string) {
  const rows = await db
    .select({
      status: documents.status,
      count: sql<number>`count(*)`,
    })
    .from(documents)
    .where(eq(documents.patientId, patientId))
    .groupBy(documents.status);

  const perStatus: Record<DocumentStatus, number> = {
    pending: 0,
    processing: 0,
    manual_review: 0,
    ready: 0,
    failed: 0,
    archived: 0,
  };

  let total = 0;
  for (const row of rows) {
    const key = row.status as DocumentStatus;
    const value = row.count ?? 0;
    perStatus[key] = value;
    total += value;
  }

  return { total, perStatus };
}
