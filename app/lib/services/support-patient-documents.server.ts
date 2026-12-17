import { and, eq, ne, sql } from "drizzle-orm";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import {
  documentAuditEntries,
  documentInsights,
  documents,
  user,
} from "~/lib/database/schema";
import { documentInsightReviewSource } from "~/lib/documents/insight-review-revision.server";
import { canTransitionDocumentStatus } from "~/lib/documents/status-machine";
import { createVersionedDocumentStatusUpdate } from "~/lib/documents/status-updates";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type { LanguageCode } from "~/lib/i18n/types";
import type { DocumentAnnotationRecord } from "~/lib/services/document-annotations.server";
import { createDocumentAnnotation } from "~/lib/services/document-annotations.server";

import type { PatientDocumentSummary } from "~/lib/services/patient-dashboard.server";
import {
  getPatientDocumentDetail,
  getPatientDocuments,
} from "~/lib/services/patient-dashboard.server";
import { getUserLanguage } from "~/lib/services/user-language.server";

export async function getSupportPatientDocuments(
  patientId: string,
  { limit = 20, after }: { limit?: number; after?: string } = {},
): Promise<PatientDocumentSummary[]> {
  return getPatientDocuments(patientId, { limit, after });
}

export type SupportDocumentDetail = NonNullable<
  Awaited<ReturnType<typeof getPatientDocumentDetail>>
>;

export async function getSupportPatientDocumentDetail(
  patientId: string,
  documentId: string,
) {
  return getPatientDocumentDetail(patientId, documentId);
}

export async function addSupportDocumentAnnotation({
  patientId,
  documentId,
  authorId,
  body,
  excerpt,
  uiLanguage,
}: {
  patientId: string;
  documentId: string;
  authorId: string;
  body: string;
  excerpt?: string | null;
  uiLanguage?: LanguageCode;
}): Promise<DocumentAnnotationRecord> {
  return createDocumentAnnotation({
    patientId,
    documentId,
    authorId,
    body,
    excerpt,
    uiLanguage,
  });
}

export async function updateSupportDocumentStatus({
  patientId,
  documentId,
  actorId,
  expectedVersion,
  status,
}: {
  patientId: string;
  documentId: string;
  actorId: string;
  expectedVersion: number;
  status: "ready" | "failed";
}) {
  const document = await db.query.documents.findFirst({
    columns: {
      id: true,
      status: true,
      statusVersion: true,
    },
    where: and(
      eq(documents.id, documentId),
      eq(documents.patientId, patientId),
    ),
  });

  if (!document) {
    throw new Error("document_not_found");
  }

  if (
    document.statusVersion !== expectedVersion ||
    document.status === "archived"
  )
    throw new Error("document_changed");
  if (document.status === status) return false;

  if (!canTransitionDocumentStatus(document.status, status))
    throw new Error("document_changed");
  const uiLanguage = await resolvePatientUiLanguage(patientId);
  const uiCopy = getMergedDictionary(uiLanguage);
  const previewSuccess = uiCopy.supportWorkspace.documentsPreview.success;
  const now = new Date();
  const updated = await db
    .update(documents)
    .set(createVersionedDocumentStatusUpdate(status, now))
    .where(
      and(
        eq(documents.id, documentId),
        eq(documents.patientId, patientId),
        eq(documents.statusVersion, expectedVersion),
        eq(documents.status, document.status),
      ),
    )
    .returning({ id: documents.id });
  if (!updated.length) throw new Error("document_changed");
  await db.insert(documentAuditEntries).values({
    id: crypto.randomUUID(),
    documentId,
    action: status === "ready" ? "status_ready" : "status_follow_up",
    actorId,
    notes:
      status === "ready"
        ? previewSuccess["status-ready"]
        : previewSuccess["status-flagged"],
    createdAt: now,
  });
  return true;
}

export async function reviewSupportDocumentSummary({
  patientId,
  documentId,
  jobId,
  expectedVersion,
  expectedInsightRevision,
  reviewerId,
}: {
  patientId: string;
  documentId: string;
  jobId: string;
  expectedVersion: number;
  expectedInsightRevision: string;
  reviewerId: string;
}) {
  const [insight] = await db
    .select({
      reviewSource: documentInsightReviewSource,
      insightMetadata: documentInsights.insightMetadata,
      summary: documentInsights.summary,
    })
    .from(documentInsights)
    .where(
      and(
        eq(documentInsights.jobId, jobId),
        eq(documentInsights.documentId, documentId),
        eq(documentInsights.patientId, patientId),
      ),
    )
    .limit(1);

  if (!insight) throw new Error("document_extraction_not_found");
  if (
    !insight.summary?.trim() ||
    safeParseMetadata(insight.insightMetadata).summaryReview ||
    (await sha256Hex(insight.reviewSource)) !== expectedInsightRevision
  )
    throw new Error("document_changed");

  const reviewer = await db.query.user.findFirst({
    where: eq(user.id, reviewerId),
    columns: { role: true, isProfessional: true },
  });
  const isQualifiedClinicalReviewer = Boolean(
    reviewer?.isProfessional &&
      (reviewer.role === "caregiver_family_doctor" ||
        reviewer.role === "caregiver_oncologist"),
  );
  if (!isQualifiedClinicalReviewer) {
    throw new Error("clinical_reviewer_required");
  }

  const now = new Date();
  const uiLanguage = await resolvePatientUiLanguage(patientId);
  const uiCopy = getMergedDictionary(uiLanguage);
  const previewSuccess = uiCopy.supportWorkspace.documentsPreview.success;
  const currentMetadata = safeParseMetadata(insight.insightMetadata);
  const insightMetadata = JSON.stringify({
    ...currentMetadata,
    summaryReview: {
      scope: "summary_and_highlights",
      version: 1,
      reviewedAt: now.toISOString(),
      reviewerId,
      jobId,
      revision: expectedInsightRevision,
    },
  });
  // This is not a clinical publication. Do not update the extraction's
  // timestamps, reviewer columns, accepted facts or snapshot identity.
  const reviewed = await db
    .update(documentInsights)
    .set({ insightMetadata })
    .where(
      and(
        eq(documentInsights.jobId, jobId),
        eq(documentInsights.documentId, documentId),
        eq(documentInsights.patientId, patientId),
        sql`${documentInsightReviewSource} = ${insight.reviewSource}`,
        sql`EXISTS (
      SELECT 1 FROM ${documents} WHERE ${documents.id} = ${documentId}
      AND ${documents.patientId} = ${patientId} AND ${ne(documents.status, "archived")}
      AND ${documents.statusVersion} = ${expectedVersion}
      AND (SELECT id FROM document_processing_jobs WHERE document_id = ${documentId}
           ORDER BY queued_at DESC, rowid DESC LIMIT 1) = ${jobId}
      AND (SELECT job_id FROM document_insights WHERE document_id = ${documentId}
           ORDER BY updated_at DESC, rowid DESC LIMIT 1) = ${jobId})`,
      ),
    )
    .returning({ id: documentInsights.jobId });
  if (!reviewed.length) throw new Error("document_changed");
  await db.insert(documentAuditEntries).values({
    id: crypto.randomUUID(),
    documentId,
    action: "summary_reviewed",
    actorId: reviewerId,
    notes: previewSuccess["summary-reviewed"],
    createdAt: now,
  });
}

function safeParseMetadata(value: string | null): Record<string, unknown> {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

async function resolvePatientUiLanguage(
  patientId: string,
): Promise<LanguageCode> {
  return getUserLanguage(patientId);
}
