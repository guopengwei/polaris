import type { getWorkerDb } from "@workers/shared/database";
import { and, desc, eq } from "drizzle-orm";
import type { PhiAnonymizer } from "~/lib/anonymization/phi-anonymization";
import { sha256Hex } from "~/lib/crypto/hash";
import {
  documentInsights,
  documentProcessingJobs,
  documents,
  user,
} from "~/lib/database/schema";
import { isClinicianVerifiedSourceFact } from "~/lib/documents/clinical-insight-trust";
import { readInsightTextArtifacts } from "~/lib/documents/insight-artifacts";
import type {
  MolecularTumorBoardPayload,
  MolecularTumorBoardSourceReference,
  TumorBoardSourceDocument,
  TumorBoardSources,
} from "./types";
import { toIsoString } from "./utils";

export async function getTumorBoardSourcesById(
  db: ReturnType<typeof getWorkerDb>,
  r2: Pick<R2Bucket, "get">,
  patientId: string,
  sourceDocuments: MolecularTumorBoardPayload["sourceDocuments"],
): Promise<TumorBoardSources> {
  const resolveDoc = async (
    legacyDocumentId: string,
    reference: MolecularTumorBoardSourceReference | undefined,
  ): Promise<TumorBoardSourceDocument | null> => {
    if (!reference) {
      throw new Error(
        "Molecular tumor board task source is not pinned to an insight",
      );
    }
    if (
      reference.documentId !== legacyDocumentId ||
      reference.insightId !== reference.sourceJobId
    ) {
      throw new Error("Molecular tumor board task source identity is invalid");
    }

    const [row] = await db
      .select({
        documentId: documents.id,
        title: documents.title,
        documentType: documents.documentType,
        uploadedAt: documents.uploadedAt,
        documentUpdatedAt: documents.updatedAt,
        documentVersion: documents.version,
        documentChecksum: documents.checksum,
        documentInsightId: documentInsights.jobId,
        sourceJobId: documentProcessingJobs.id,
        extractedText: documentInsights.extractedText,
        markdown: documentInsights.markdown,
        extractedTextStorageKey: documentInsights.extractedTextStorageKey,
        markdownStorageKey: documentInsights.markdownStorageKey,
        insightUpdatedAt: documentInsights.updatedAt,
        insightMetadata: documentInsights.insightMetadata,
        reviewedAt: documentInsights.reviewedAt,
        reviewedBy: documentInsights.reviewedBy,
        reviewerRole: user.role,
        reviewerIsProfessional: user.isProfessional,
      })
      .from(documentInsights)
      .innerJoin(
        documents,
        and(
          eq(documents.id, documentInsights.documentId),
          eq(documents.patientId, documentInsights.patientId),
        ),
      )
      .innerJoin(
        documentProcessingJobs,
        and(
          eq(documentProcessingJobs.id, documentInsights.jobId),
          eq(documentProcessingJobs.documentId, documentInsights.documentId),
          eq(documentProcessingJobs.patientId, documentInsights.patientId),
        ),
      )
      .leftJoin(user, eq(documentInsights.reviewedBy, user.id))
      .where(
        and(
          eq(documents.id, reference.documentId),
          eq(documents.patientId, patientId),
          eq(documents.status, "ready"),
          eq(documentInsights.documentId, reference.documentId),
          eq(documentInsights.patientId, patientId),
          eq(documentInsights.jobId, reference.insightId),
          eq(documentProcessingJobs.status, "completed"),
        ),
      )
      .limit(1);

    if (!row) return null;
    if (
      row.sourceJobId !== reference.sourceJobId ||
      row.documentVersion !== reference.documentVersion ||
      row.documentChecksum !== reference.documentChecksum
    ) {
      throw new Error(
        "Molecular tumor board source document changed after the task was queued",
      );
    }

    if (!isClinicianVerifiedSourceFact(row)) {
      throw new Error(
        "Molecular tumor board source clinician verification is missing or revoked",
      );
    }

    const [latestJob] = await db
      .select({
        id: documentProcessingJobs.id,
        status: documentProcessingJobs.status,
      })
      .from(documentProcessingJobs)
      .where(
        and(
          eq(documentProcessingJobs.documentId, reference.documentId),
          eq(documentProcessingJobs.patientId, patientId),
        ),
      )
      .orderBy(
        desc(documentProcessingJobs.queuedAt),
        desc(documentProcessingJobs.updatedAt),
        desc(documentProcessingJobs.id),
      )
      .limit(1);

    if (
      !latestJob ||
      latestJob.id !== reference.sourceJobId ||
      latestJob.status !== "completed"
    ) {
      throw new Error(
        "Molecular tumor board source is stale because a newer processing job exists",
      );
    }

    const text = await readInsightTextArtifacts({ r2, insight: row });
    const extractedText = text.markdown ?? text.extractedText ?? null;
    if (!extractedText) return null;

    const contentChecksum = await sha256Hex(extractedText);
    if (contentChecksum !== reference.contentChecksum) {
      throw new Error(
        "Molecular tumor board source content changed after the task was queued",
      );
    }

    return {
      documentId: row.documentId,
      documentInsightId: row.documentInsightId,
      sourceJobId: row.sourceJobId,
      documentVersion: row.documentVersion,
      documentChecksum: row.documentChecksum,
      contentChecksum,
      title: row.title,
      documentType: row.documentType,
      uploadedAt: toIsoString(row.uploadedAt),
      updatedAt:
        toIsoString(row.insightUpdatedAt) ?? toIsoString(row.documentUpdatedAt),
      extractedText,
    };
  };

  return {
    pathologyReport: await resolveDoc(
      sourceDocuments.pathologyDocumentId,
      sourceDocuments.pathologySource,
    ),
    genomicsReport: await resolveDoc(
      sourceDocuments.genomicsDocumentId,
      sourceDocuments.genomicsSource,
    ),
  };
}

export function anonymizeTumorBoardDocument(
  document: TumorBoardSourceDocument,
  anonymizer: PhiAnonymizer,
): TumorBoardSourceDocument {
  const anonymizeField = (value: string | null) =>
    value ? anonymizer.anonymize(value, { removeAllDates: true }) : value;

  return {
    ...document,
    title: anonymizeField(document.title),
    documentType: anonymizeField(document.documentType),
    uploadedAt: null,
    updatedAt: null,
    extractedText: anonymizer.anonymize(document.extractedText, {
      removeAllDates: true,
    }),
  };
}
