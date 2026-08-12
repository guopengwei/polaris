import { and, eq } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import {
  documentAuditEntries,
  documentInsights,
  documents,
  user,
} from "~/lib/database/schema";
import { createVersionedDocumentStatusUpdate } from "~/lib/documents/status-updates";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type { LanguageCode } from "~/lib/i18n/types";
import type { DocumentAnnotationRecord } from "~/lib/services/document-annotations.server";
import { createDocumentAnnotation } from "~/lib/services/document-annotations.server";
import { updatePatientContextSnapshot } from "~/lib/services/patient-context.server";
import type { PatientDocumentSummary } from "~/lib/services/patient-dashboard.server";
import {
  getPatientDocumentDetail,
  getPatientDocuments,
} from "~/lib/services/patient-dashboard.server";
import { getUserLanguage } from "~/lib/services/user-language.server";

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
  // Use batch instead of transaction (Cloudflare basic plan doesn't support transactions)
  await db.batch([
    db
      .update(documents)
      .set(createVersionedDocumentStatusUpdate(status, now))
      .where(
        and(eq(documents.id, documentId), eq(documents.patientId, patientId)),
      ),
    db.insert(documentAuditEntries).values({
      id: crypto.randomUUID(),
      documentId,
      action: status === "ready" ? "status_ready" : "status_follow_up",
      actorId,
      notes:
        status === "ready"
          ? previewSuccess["status-ready"]
          : previewSuccess["status-flagged"],
      createdAt: now,
    }),
  ] as const);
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
    clinicalVerification: {
      status: "clinician_verified",
      scope: "source_fact_by_fact",
      version: 1,
      verifiedAt: now.toISOString(),
      reviewerId,
    },
  });
  // Use batch instead of transaction (Cloudflare basic plan doesn't support transactions)
  await db.batch([
    db
      .update(documentInsights)
      .set({
        reviewedAt: now,
        reviewedBy: reviewerId,
        insightMetadata,
        updatedAt: now,
      })
      .where(eq(documentInsights.jobId, jobId)),
    db.insert(documentAuditEntries).values({
      id: crypto.randomUUID(),
      documentId,
      action: "extraction_approved",
      actorId: reviewerId,
      notes: previewSuccess["extraction-approved"],
      createdAt: now,
    }),
  ] as const);

  await updatePatientContextSnapshot(db, patientId);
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
