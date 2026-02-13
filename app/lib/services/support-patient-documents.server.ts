import { and, eq } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import {
  documentAuditEntries,
  documentInsights,
  documents,
  patientProfiles,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync";
import type { LanguageCode } from "~/lib/i18n/types";
import type { DocumentAnnotationRecord } from "~/lib/services/document-annotations.server";
import { createDocumentAnnotation } from "~/lib/services/document-annotations.server";
import type { PatientDocumentSummary } from "~/lib/services/patient-dashboard.server";
import {
  getPatientDocumentDetail,
  getPatientDocuments,
} from "~/lib/services/patient-dashboard.server";

export async function getSupportPatientDocuments(
  patientId: string,
  { limit = 20 }: { limit?: number } = {},
): Promise<PatientDocumentSummary[]> {
  return getPatientDocuments(patientId, { limit });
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
  status,
}: {
  patientId: string;
  documentId: string;
  actorId: string;
  status: "ready" | "failed";
}) {
  const document = await db.query.documents.findFirst({
    columns: {
      id: true,
      status: true,
    },
    where: and(
      eq(documents.id, documentId),
      eq(documents.patientId, patientId),
    ),
  });

  if (!document) {
    throw new Error("document_not_found");
  }

  if (document.status === status) {
    return;
  }

  const uiLanguage = await resolvePatientUiLanguage(patientId);
  const uiCopy = getMergedDictionary(uiLanguage);
  const previewSuccess = uiCopy.supportWorkspace.documentsPreview.success;
  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .update(documents)
      .set({ status, updatedAt: now })
      .where(
        and(eq(documents.id, documentId), eq(documents.patientId, patientId)),
      );
    await tx.insert(documentAuditEntries).values({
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
  });
}

export async function approveSupportDocumentExtraction({
  patientId,
  documentId,
  jobId,
  reviewerId,
}: {
  patientId: string;
  documentId: string;
  jobId: string;
  reviewerId: string;
}) {
  const insight = await db.query.documentInsights.findFirst({
    where: and(
      eq(documentInsights.jobId, jobId),
      eq(documentInsights.documentId, documentId),
      eq(documentInsights.patientId, patientId),
    ),
  });

  if (!insight) {
    throw new Error("document_extraction_not_found");
  }

  if (insight.reviewedAt) {
    return; // Already reviewed
  }

  const now = new Date();
  const uiLanguage = await resolvePatientUiLanguage(patientId);
  const uiCopy = getMergedDictionary(uiLanguage);
  const previewSuccess = uiCopy.supportWorkspace.documentsPreview.success;
  await db.transaction(async (tx) => {
    await tx
      .update(documentInsights)
      .set({ reviewedAt: now, reviewedBy: reviewerId })
      .where(eq(documentInsights.jobId, jobId));

    await tx.insert(documentAuditEntries).values({
      id: crypto.randomUUID(),
      documentId,
      action: "extraction_approved",
      actorId: reviewerId,
      notes: previewSuccess["extraction-approved"],
      createdAt: now,
    });
  });
}

async function resolvePatientUiLanguage(
  patientId: string,
): Promise<LanguageCode> {
  const profile = await db.query.patientProfiles.findFirst({
    where: eq(patientProfiles.patientId, patientId),
    columns: {
      preferredLanguage: true,
    },
  });

  const preferred = profile?.preferredLanguage?.trim() ?? "";
  return isLanguageCode(preferred) ? preferred : DEFAULT_LANGUAGE;
}
