import { getR2Binding } from "@workers/shared/bindings";
import { and, desc, eq, lt, ne, or, sql } from "drizzle-orm";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import {
  documentAnnotations,
  documentAuditEntries,
  documentInsights,
  documentProcessingJobs,
  documentRecoveryBatches,
  documents,
} from "~/lib/database/schema";
import { readInsightTextArtifacts } from "~/lib/documents/insight-artifacts";
import { documentInsightReviewSource } from "~/lib/documents/insight-review-revision.server";
import {
  parseDocumentMetadata,
  parseExtractionMetadata,
  parseInsightMetadata,
} from "~/lib/documents/metadata-contracts";
import { hasDocumentProviderTimeout } from "~/lib/documents/provider-timeout";
import type {
  DocumentJobStatus,
  DocumentStatus,
  DocumentsQueryOptions,
  DocumentTextPayload,
  PatientDocumentSummary,
} from "./types";
import {
  buildPatientDateDisplay,
  normalizePatientDateConfidence,
  normalizePatientDateSource,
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
    nextRetryAt: Date | null;
    lastProgressAt: Date;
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
      nextRetryAt: toIsoString(row.nextRetryAt),
      lastProgressAt: toIsoString(row.lastProgressAt),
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
    extractionMetadata?: string | null;
    insightMetadata?: string | null;
    updatedAt?: Date | string | number | null;
  }>,
) {
  const map = new Map<string, PatientDocumentSummary["insight"]>();
  for (const row of rows) {
    if (map.has(row.documentId)) {
      continue;
    }
    map.set(row.documentId, {
      manualReviewReason: hasDocumentProviderTimeout({
        insightMetadata: row.insightMetadata ?? null,
        extractionMetadata: row.extractionMetadata ?? null,
      })
        ? "technical_failure"
        : (parseInsightMetadata(row.insightMetadata)?.manualReviewReason ??
          null),
      summary: row.summary,
      highlights: safeParseJson<string[]>(row.highlights) ?? [],
      tokenCount: row.tokenCount,
    });
  }
  return map;
}

export async function getPatientDocuments(
  patientId: string,
  { limit = 50, status, after }: DocumentsQueryOptions = {},
): Promise<PatientDocumentSummary[]> {
  const baseWhere = eq(documents.patientId, patientId);
  const where = status
    ? and(baseWhere, eq(documents.status, status))
    : and(baseWhere, ne(documents.status, "archived"));

  const cursor = after
    ? await db.query.documents.findFirst({
        where: and(baseWhere, eq(documents.id, after)),
      })
    : null;
  if (after && !cursor) return [];
  const rows = await db.query.documents.findMany({
    where: cursor
      ? and(
          where,
          or(
            lt(documents.uploadedAt, cursor.uploadedAt),
            and(
              eq(documents.uploadedAt, cursor.uploadedAt),
              lt(documents.createdAt, cursor.createdAt),
            ),
            and(
              eq(documents.uploadedAt, cursor.uploadedAt),
              eq(documents.createdAt, cursor.createdAt),
              lt(documents.id, cursor.id),
            ),
          ),
        )
      : where,
    orderBy: (document, { desc: orderDesc }) => [
      orderDesc(document.uploadedAt),
      orderDesc(document.createdAt),
      orderDesc(document.id),
    ],
    limit,
  });

  if (rows.length === 0) {
    return [];
  }

  const documentIds = sql`json_each(${JSON.stringify(rows.map((row) => row.id))})`;

  const [jobRows, insightRows, recoveryBatchRows] = await Promise.all([
    db
      .select({
        id: documentProcessingJobs.id,
        documentId: documentProcessingJobs.documentId,
        status: documentProcessingJobs.status,
        currentStage: documentProcessingJobs.currentStage,
        nextRetryAt: documentProcessingJobs.nextRetryAt,
        lastProgressAt: documentProcessingJobs.updatedAt,
        queuedAt: documentProcessingJobs.queuedAt,
        completedAt: documentProcessingJobs.completedAt,
        attempts: documentProcessingJobs.attempts,
        lastError: documentProcessingJobs.lastError,
      })
      .from(documentProcessingJobs)
      .where(
        sql`${documentProcessingJobs.id} IN (SELECT (SELECT j.id FROM document_processing_jobs j WHERE j.document_id = ids.value ORDER BY j.queued_at DESC, j.rowid DESC LIMIT 1) FROM ${documentIds} ids)`,
      ),
    db
      .select({
        documentId: documentInsights.documentId,
        extractionMetadata: documentInsights.extractionMetadata,
        insightMetadata: documentInsights.insightMetadata,
        summary: documentInsights.summary,
        highlights: documentInsights.highlights,
        tokenCount: documentInsights.tokenCount,
      })
      .from(documentInsights)
      .where(
        sql`${documentInsights.jobId} IN (SELECT (SELECT i.job_id FROM document_insights i WHERE i.document_id = ids.value ORDER BY i.updated_at DESC, i.rowid DESC LIMIT 1) FROM ${documentIds} ids)`,
      ),
    db
      .select({
        recoveredDocumentId: documentRecoveryBatches.recoveredDocumentId,
        pageCount: documentRecoveryBatches.pageCount,
      })
      .from(documentRecoveryBatches)
      .where(
        sql`${documentRecoveryBatches.recoveredDocumentId} IN (SELECT value FROM ${documentIds})`,
      ),
  ]);

  const latestJobMap = reduceLatestJobs(jobRows);
  const insightMap = reduceInsights(insightRows);
  const recoveryBatchByDocumentId = new Map(
    recoveryBatchRows.map((row) => [row.recoveredDocumentId, row]),
  );

  return rows.map((row) => {
    const documentDate = row.documentDate ?? null;
    const documentDateDisplay = documentDate
      ? buildPatientDateDisplay({
          storedDate: documentDate,
          source: row.documentDateSource,
          confidence: row.documentDateConfidence,
          note: row.documentDateNote,
        })
      : {};

    return {
      id: row.id,
      title: row.title,
      documentType: row.documentType,
      documentDate,
      documentDateSource: row.documentDateSource
        ? normalizePatientDateSource(row.documentDateSource)
        : null,
      documentDateConfidence: row.documentDateConfidence
        ? normalizePatientDateConfidence(row.documentDateConfidence)
        : null,
      documentDateNote: row.documentDateNote ?? null,
      ...documentDateDisplay,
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
    };
  });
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

  const [jobs, insightRows, annotations] = await Promise.all([
    db
      .select({
        id: documentProcessingJobs.id,
        status: documentProcessingJobs.status,
        currentStage: documentProcessingJobs.currentStage,
        nextRetryAt: documentProcessingJobs.nextRetryAt,
        lastProgressAt: documentProcessingJobs.updatedAt,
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
      .orderBy(desc(documentProcessingJobs.queuedAt), sql`rowid DESC`)
      .limit(10),
    db
      .select({
        jobId: documentInsights.jobId,
        reviewSource: documentInsightReviewSource,
        documentId: documentInsights.documentId,
        summary: documentInsights.summary,
        clinicalImplications: documentInsights.clinicalImplications,
        highlights: documentInsights.highlights,
        tokenCount: documentInsights.tokenCount,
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
      .orderBy(desc(documentInsights.updatedAt), sql`rowid DESC`)
      .limit(1),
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
  const extractionMetadata = parseExtractionMetadata(
    insight?.extractionMetadata,
  );
  const insightMetadata = parseInsightMetadata(insight?.insightMetadata);
  const clinicalImplications =
    normalizeClinicalImplications(insight?.clinicalImplications) ??
    normalizeClinicalImplications(
      typeof insightMetadata?.clinicalImplications === "string"
        ? insightMetadata.clinicalImplications
        : null,
    );

  const normalizedDocument = {
    ...document,
    metadata: parseDocumentMetadata(document.metadata),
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
          jobId: insight.jobId,
          reviewRevision: await sha256Hex(insight.reviewSource),
          documentId: insight.documentId,
          summary: insight.summary,
          highlights: insightHighlights,
          tokenCount: insight.tokenCount,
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

export async function getPatientDocumentText(
  patientId: string,
  documentId: string,
): Promise<DocumentTextPayload | null> {
  const [row] = await db
    .select({
      documentId: documentInsights.documentId,
      markdown: documentInsights.markdown,
      extractedText: documentInsights.extractedText,
      markdownStorageKey: documentInsights.markdownStorageKey,
      extractedTextStorageKey: documentInsights.extractedTextStorageKey,
      updatedAt: documentInsights.updatedAt,
    })
    .from(documentInsights)
    .innerJoin(documents, eq(documents.id, documentInsights.documentId))
    .where(
      and(
        eq(documentInsights.documentId, documentId),
        eq(documentInsights.patientId, patientId),
        eq(documents.patientId, patientId),
      ),
    )
    .orderBy(desc(documentInsights.updatedAt))
    .limit(1);

  if (!row) return null;
  const text = await readInsightTextArtifacts({
    r2: getR2Binding(),
    insight: row,
  });

  return {
    documentId: row.documentId,
    markdown: text.markdown,
    extractedText: text.extractedText,
    updatedAt: toIsoString(row.updatedAt),
  };
}

export async function getPatientDocumentAuditTrail(
  patientId: string,
  documentId: string,
) {
  const document = await db
    .select({ id: documents.id })
    .from(documents)
    .where(
      and(eq(documents.id, documentId), eq(documents.patientId, patientId)),
    )
    .limit(1);

  if (document.length === 0) {
    return null;
  }

  const rows = await db
    .select({
      id: documentAuditEntries.id,
      documentId: documentAuditEntries.documentId,
      action: documentAuditEntries.action,
      actorId: documentAuditEntries.actorId,
      notes: documentAuditEntries.notes,
      createdAt: documentAuditEntries.createdAt,
    })
    .from(documentAuditEntries)
    .where(eq(documentAuditEntries.documentId, documentId))
    .orderBy(desc(documentAuditEntries.createdAt));

  return rows.map((entry) => ({
    ...entry,
    createdAt: toIsoString(entry.createdAt),
  }));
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
