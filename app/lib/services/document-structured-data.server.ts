import { and, desc, eq, isNull, ne, or, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import {
  classifyLabResult,
  isEligibleLabResult,
} from "~/lib/clinical/lab-results";
import { standardizeBiomarker } from "~/lib/clinical/unit-conversion";
import type * as schema from "~/lib/database/schema";
import {
  biomarkerResults,
  documentEntities,
  documentInsights,
  documentProcessingJobs,
  documents,
  patientProfiles,
  timelineEvents,
} from "~/lib/database/schema";
import {
  parseInsightMetadata,
  serializeInsightMetadata,
} from "~/lib/documents/metadata-contracts";
import type { StructuredExtractionResult } from "~/lib/documents/structured-extraction";
import { selectPrimaryOncologyDiagnosis } from "~/lib/services/patient-diagnosis.server";

type PolarisDb = DrizzleD1Database<typeof schema>;
const TIMELINE_EVENT_BATCH_SIZE = 7;

type PersistLogger = {
  info?: (message: string, meta?: Record<string, unknown>) => void;
  error?: (message: string, meta?: Record<string, unknown>) => void;
};

export class StructuredPersistenceError extends Error {
  status?: number;
  code?: string;

  constructor(
    message: string,
    options: { cause?: unknown; status?: number; code?: string } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = "StructuredPersistenceError";
    this.status = options.status;
    this.code = options.code;
  }
}

type PersistStructuredDataOptions = {
  db: PolarisDb;
  documentId: string;
  patientId: string;
  jobId: string;
  structured: StructuredExtractionResult;
  logger?: PersistLogger;
};

type DateReviewMetadata = {
  required: boolean;
  lowConfidenceTimelineEvents: number;
  lowConfidenceLabResults: number;
  omittedLabResultsMissingDate: number;
  omittedTimelineEventsMissingDate: number;
};

function isLowConfidenceUploadFallbackDate(
  source: string | null | undefined,
  confidence: string | null | undefined,
) {
  return source === "upload_date" && confidence === "low";
}

function isHighConfidenceClinicalDate(
  source: string | null | undefined,
  confidence: string | null | undefined,
) {
  return confidence === "high" && source !== "upload_date";
}

function shouldExistingDateDeduplicateIncomingDate({
  existingSource,
  existingConfidence,
  incomingSource,
  incomingConfidence,
}: {
  existingSource: string | null | undefined;
  existingConfidence: string | null | undefined;
  incomingSource: string | null | undefined;
  incomingConfidence: string | null | undefined;
}) {
  return !(
    isLowConfidenceUploadFallbackDate(existingSource, existingConfidence) &&
    isHighConfidenceClinicalDate(incomingSource, incomingConfidence)
  );
}

function isAuthoritativeDocumentDateProvenance(
  source: string | null | undefined,
  confidence: string | null | undefined,
) {
  return (
    confidence === "high" && (source === "manual" || source === "document_date")
  );
}

function shouldApplyDocumentDateToRow(
  source: string | null | undefined,
  confidence: string | null | undefined,
) {
  const normalizedSource = source ?? "legacy_unknown";
  const normalizedConfidence = confidence ?? "unknown";

  return (
    (normalizedSource === "upload_date" && normalizedConfidence === "low") ||
    (normalizedSource === "legacy_unknown" &&
      normalizedConfidence === "unknown") ||
    (normalizedSource === "model_reference" &&
      normalizedConfidence === "unknown")
  );
}

export async function persistStructuredData({
  db,
  documentId,
  patientId,
  jobId,
  structured,
  logger,
}: PersistStructuredDataOptions) {
  const latestJobId = await getLatestDocumentJobId(db, documentId);

  if (latestJobId && latestJobId !== jobId) {
    logger?.info?.("Skipping structured persistence for stale job", {
      documentId,
      jobId,
      latestJobId,
    });
    return;
  }

  const [documentRecord] = await db
    .select({
      documentDate: documents.documentDate,
      documentDateSource: documents.documentDateSource,
      documentDateConfidence: documents.documentDateConfidence,
    })
    .from(documents)
    .where(
      and(eq(documents.id, documentId), eq(documents.patientId, patientId)),
    )
    .limit(1);

  if (!documentRecord) {
    throw new StructuredPersistenceError("Document not found", {
      status: 404,
      code: "document_not_found",
    });
  }

  const now = new Date();
  const metadata = JSON.stringify({ source: "structured_extraction" });
  const clinicalImplications = normalizeClinicalImplications(
    structured.clinicalImplications,
  );
  const currentDocumentDate =
    typeof documentRecord.documentDate === "string" &&
    documentRecord.documentDate.trim().length > 0
      ? documentRecord.documentDate.trim()
      : null;
  const extractedDocumentDate =
    typeof structured.documentDate === "string"
      ? structured.documentDate.trim()
      : "";
  const extractedDocumentDateSource =
    structured.documentDateSource ?? "document_date";
  const extractedDocumentDateConfidence =
    structured.documentDateConfidence ?? "high";
  const extractedDocumentDateNote = structured.documentDateNote ?? null;
  const currentDocumentDateIsLowConfidenceUploadFallback =
    currentDocumentDate !== null &&
    isLowConfidenceUploadFallbackDate(
      documentRecord.documentDateSource,
      documentRecord.documentDateConfidence,
    );
  const currentDocumentDateIsAuthoritative =
    currentDocumentDate !== null &&
    isAuthoritativeDocumentDateProvenance(
      documentRecord.documentDateSource,
      documentRecord.documentDateConfidence,
    );
  const extractedDocumentDateIsAuthoritative =
    extractedDocumentDate.length > 0 &&
    isAuthoritativeDocumentDateProvenance(
      extractedDocumentDateSource,
      extractedDocumentDateConfidence,
    );
  const shouldPersistDocumentDate =
    extractedDocumentDate.length > 0 &&
    (currentDocumentDate === null ||
      (currentDocumentDateIsLowConfidenceUploadFallback &&
        extractedDocumentDateIsAuthoritative));
  const authoritativeDocumentDate = currentDocumentDateIsAuthoritative
    ? currentDocumentDate
    : shouldPersistDocumentDate && extractedDocumentDateIsAuthoritative
      ? extractedDocumentDate
      : null;

  const timelineRows =
    structured.timelineEvents.length > 0
      ? structured.timelineEvents.map((event) => {
          const useDocumentDate =
            authoritativeDocumentDate &&
            shouldApplyDocumentDateToRow(
              event.eventDateSource,
              event.eventDateConfidence,
            );

          return {
            id: crypto.randomUUID(),
            patientId,
            documentId,
            sourceJobId: jobId,
            eventType: event.eventType,
            eventDate: useDocumentDate
              ? authoritativeDocumentDate
              : event.eventDate,
            eventDateSource: useDocumentDate
              ? "document_date"
              : event.eventDateSource,
            eventDateConfidence: useDocumentDate
              ? "high"
              : event.eventDateConfidence,
            eventDateNote: useDocumentDate
              ? null
              : (event.eventDateNote ?? null),
            title: event.title,
            description: event.description ?? "",
            metadata,
            createdAt: now,
            updatedAt: now,
          };
        })
      : [];

  const structuredLabResults =
    structured.labResults.length > 0
      ? structured.labResults
      : structured.biomarkers;

  const labResultRows =
    structuredLabResults.length > 0
      ? structuredLabResults
          .map((labResult) => {
            const classification = classifyLabResult({
              name: labResult.name,
              resultType: labResult.type,
              value: labResult.type === "numeric" ? labResult.value : null,
              stringValue:
                labResult.type === "qualitative" ? labResult.value : null,
              unit: labResult.type === "numeric" ? labResult.unit : "",
              referenceMin:
                labResult.type === "numeric"
                  ? (labResult.referenceMin ?? null)
                  : null,
              referenceMax:
                labResult.type === "numeric"
                  ? (labResult.referenceMax ?? null)
                  : null,
              relevanceReasons: labResult.relevanceReasons ?? [],
            });
            if (!isEligibleLabResult(classification)) {
              return null;
            }

            if (labResult.type === "qualitative") {
              const useDocumentDate =
                authoritativeDocumentDate &&
                shouldApplyDocumentDateToRow(
                  labResult.observedAtSource,
                  labResult.observedAtConfidence,
                );
              const value = labResult.value.toLowerCase();
              const negativePhrase =
                /(not\s+detected|no\s+mutation|negative\b|wild[-\s]?type|absent|retained|intact)/i;
              const positiveSignal =
                /(positive|detected|mutation|mutated|amplified|fusion|overexpress)/i;
              const isFlagged =
                !negativePhrase.test(value) && positiveSignal.test(value);

              return {
                id: crypto.randomUUID(),
                patientId,
                documentId,
                sourceJobId: jobId,
                biomarker: classification.name,
                resultType: "qualitative" as const,
                value: null,
                stringValue: labResult.value,
                unit: "",
                referenceMin: null,
                referenceMax: null,
                isFlagged,
                observedAt: useDocumentDate
                  ? authoritativeDocumentDate
                  : labResult.observedAt,
                observedAtSource: useDocumentDate
                  ? "document_date"
                  : labResult.observedAtSource,
                observedAtConfidence: useDocumentDate
                  ? "high"
                  : labResult.observedAtConfidence,
                observedAtNote: useDocumentDate
                  ? null
                  : (labResult.observedAtNote ?? null),
                category: classification.category,
                relevanceReasons: JSON.stringify(
                  classification.relevanceReasons,
                ),
                sourcePanel: labResult.sourcePanel ?? null,
                clinicalNote: labResult.clinicalNote ?? null,
                createdAt: now,
                updatedAt: now,
              };
            }

            const standardized = standardizeBiomarker(
              classification.name,
              labResult.value,
              labResult.unit ?? "",
              labResult.referenceMin ?? null,
              labResult.referenceMax ?? null,
            );

            const isFlagged =
              (standardized.referenceMin != null &&
                standardized.value < standardized.referenceMin) ||
              (standardized.referenceMax != null &&
                standardized.value > standardized.referenceMax);
            const useDocumentDate =
              authoritativeDocumentDate &&
              shouldApplyDocumentDateToRow(
                labResult.observedAtSource,
                labResult.observedAtConfidence,
              );

            return {
              id: crypto.randomUUID(),
              patientId,
              documentId,
              sourceJobId: jobId,
              biomarker: classification.name,
              resultType: "numeric" as const,
              value: standardized.value,
              stringValue: null,
              unit: standardized.unit,
              referenceMin: standardized.referenceMin,
              referenceMax: standardized.referenceMax,
              isFlagged,
              observedAt: useDocumentDate
                ? authoritativeDocumentDate
                : labResult.observedAt,
              observedAtSource: useDocumentDate
                ? "document_date"
                : labResult.observedAtSource,
              observedAtConfidence: useDocumentDate
                ? "high"
                : labResult.observedAtConfidence,
              observedAtNote: useDocumentDate
                ? null
                : (labResult.observedAtNote ?? null),
              category: classification.category,
              relevanceReasons: JSON.stringify(classification.relevanceReasons),
              sourcePanel: labResult.sourcePanel ?? null,
              clinicalNote: labResult.clinicalNote ?? null,
              createdAt: now,
              updatedAt: now,
            };
          })
          .filter((row): row is NonNullable<typeof row> => Boolean(row))
      : [];

  if (labResultRows.length < structuredLabResults.length) {
    logger?.info?.("Filtered non-relevant structured lab results", {
      documentId,
      jobId,
      extractedLabResults: structuredLabResults.length,
      persistedLabResults: labResultRows.length,
    });
  }

  const extractedEntityRows = [
    ...structured.entities.diagnoses.map((value) => ({
      entityType: "diagnosis",
      value,
    })),
    ...structured.entities.treatments.map((value) => ({
      entityType: "treatment",
      value,
    })),
    ...structured.entities.medications.map((value) => ({
      entityType: "medication",
      value,
    })),
  ];
  const seenEntityKeys = new Set<string>();
  const entityRows = extractedEntityRows
    .filter((entity) => {
      const key = `${entity.entityType}::${entity.value.trim().toLowerCase()}`;
      if (seenEntityKeys.has(key)) {
        return false;
      }
      seenEntityKeys.add(key);
      return true;
    })
    .map((entity) => ({
      id: crypto.randomUUID(),
      documentId,
      patientId,
      jobId,
      entityType: entity.entityType,
      value: entity.value,
      confidence: null,
      metadata,
      createdAt: now,
      updatedAt: now,
    }));
  if (entityRows.length < extractedEntityRows.length) {
    logger?.info?.("Filtered duplicate structured document entities", {
      documentId,
      jobId,
      extractedEntities: extractedEntityRows.length,
      persistedEntities: entityRows.length,
    });
  }

  // -----------------------------------------------------------------------
  // Cross-document dedup: remove biomarkers and timeline events that
  // already exist from other documents for this patient.
  // -----------------------------------------------------------------------
  const [existingBioSigs, existingTimelineSigs] = await Promise.all([
    db
      .select({
        biomarker: biomarkerResults.biomarker,
        observedAt: biomarkerResults.observedAt,
        observedAtSource: biomarkerResults.observedAtSource,
        observedAtConfidence: biomarkerResults.observedAtConfidence,
      })
      .from(biomarkerResults)
      .where(
        and(
          eq(biomarkerResults.patientId, patientId),
          ne(biomarkerResults.documentId, documentId),
        ),
      ),
    db
      .select({
        eventType: timelineEvents.eventType,
        eventDate: timelineEvents.eventDate,
        eventDateSource: timelineEvents.eventDateSource,
        eventDateConfidence: timelineEvents.eventDateConfidence,
        title: timelineEvents.title,
      })
      .from(timelineEvents)
      .where(
        and(
          eq(timelineEvents.patientId, patientId),
          ne(timelineEvents.documentId, documentId),
        ),
      ),
  ]);

  const existingBioKeys = new Map<
    string,
    { source: string | null; confidence: string | null }[]
  >();
  for (const bio of existingBioSigs) {
    const key = `${bio.biomarker.toUpperCase()}::${bio.observedAt}`;
    const signatures = existingBioKeys.get(key) ?? [];
    signatures.push({
      source: bio.observedAtSource,
      confidence: bio.observedAtConfidence,
    });
    existingBioKeys.set(key, signatures);
  }

  const existingTimelineKeys = new Map<
    string,
    { source: string | null; confidence: string | null }[]
  >();
  for (const timeline of existingTimelineSigs) {
    const key = `${timeline.eventType}::${timeline.eventDate}::${timeline.title.toUpperCase()}`;
    const signatures = existingTimelineKeys.get(key) ?? [];
    signatures.push({
      source: timeline.eventDateSource,
      confidence: timeline.eventDateConfidence,
    });
    existingTimelineKeys.set(key, signatures);
  }

  const dedupedLabResultRows = labResultRows.filter((row) => {
    const key = `${row.biomarker.toUpperCase()}::${row.observedAt}`;
    const existingSignatures = existingBioKeys.get(key) ?? [];
    return !existingSignatures.some((existing) =>
      shouldExistingDateDeduplicateIncomingDate({
        existingSource: existing.source,
        existingConfidence: existing.confidence,
        incomingSource: row.observedAtSource,
        incomingConfidence: row.observedAtConfidence,
      }),
    );
  });
  const dedupedTimelineRows = timelineRows.filter((row) => {
    const key = `${row.eventType}::${row.eventDate}::${row.title.toUpperCase()}`;
    const existingSignatures = existingTimelineKeys.get(key) ?? [];
    return !existingSignatures.some((existing) =>
      shouldExistingDateDeduplicateIncomingDate({
        existingSource: existing.source,
        existingConfidence: existing.confidence,
        incomingSource: row.eventDateSource,
        incomingConfidence: row.eventDateConfidence,
      }),
    );
  });

  const dateReviewMetadata = buildDateReviewMetadata({
    lowConfidenceTimelineEvents: dedupedTimelineRows.filter(
      (row) => row.eventDateConfidence === "low",
    ).length,
    lowConfidenceLabResults: dedupedLabResultRows.filter(
      (row) => row.observedAtConfidence === "low",
    ).length,
    omittedLabResultsMissingDate:
      structured.dateReview?.omittedLabResultsMissingDate ?? 0,
    omittedTimelineEventsMissingDate:
      structured.dateReview?.omittedTimelineEventsMissingDate ?? 0,
  });

  if (
    dedupedLabResultRows.length < labResultRows.length ||
    dedupedTimelineRows.length < timelineRows.length
  ) {
    logger?.info?.("Cross-document dedup filtered existing rows", {
      documentId,
      labResultsOriginal: labResultRows.length,
      labResultsAfterDedup: dedupedLabResultRows.length,
      timelineOriginal: timelineRows.length,
      timelineAfterDedup: dedupedTimelineRows.length,
    });
  }

  const persistRows = async (
    client: Pick<PolarisDb, "delete" | "insert" | "select" | "update">,
  ) => {
    await client
      .delete(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId));

    if (dedupedTimelineRows.length > 0) {
      for (
        let offset = 0;
        offset < dedupedTimelineRows.length;
        offset += TIMELINE_EVENT_BATCH_SIZE
      ) {
        const chunk = dedupedTimelineRows.slice(
          offset,
          offset + TIMELINE_EVENT_BATCH_SIZE,
        );
        await client.insert(timelineEvents).values(chunk);
      }
    }

    await client
      .delete(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    if (dedupedLabResultRows.length > 0) {
      const BATCH_SIZE = 2;
      for (
        let offset = 0;
        offset < dedupedLabResultRows.length;
        offset += BATCH_SIZE
      ) {
        const chunk = dedupedLabResultRows.slice(offset, offset + BATCH_SIZE);
        try {
          await client.insert(biomarkerResults).values(chunk);
        } catch (error) {
          const failure =
            error instanceof Error ? error : new Error(String(error));
          const causeMessage = describeCause(failure);
          const constraintViolation =
            causeMessage?.toLowerCase().includes("constraint") ?? false;
          logger?.error?.("Failed to persist biomarker results", {
            error: failure.message,
            cause: causeMessage,
            labResultCount: dedupedLabResultRows.length,
            chunkSize: chunk.length,
            chunkOffset: offset,
            documentId,
            jobId,
          });
          throw new StructuredPersistenceError(
            "Failed to persist biomarker results",
            {
              cause: failure,
              status: constraintViolation ? 400 : 500,
              code: "biomarker_persistence_failed",
            },
          );
        }
      }
    }

    await client
      .delete(documentEntities)
      .where(eq(documentEntities.documentId, documentId));

    if (entityRows.length > 0) {
      const BATCH_SIZE = 8;
      for (let offset = 0; offset < entityRows.length; offset += BATCH_SIZE) {
        const chunk = entityRows.slice(offset, offset + BATCH_SIZE);
        try {
          await client.insert(documentEntities).values(chunk);
        } catch (error) {
          const failure =
            error instanceof Error ? error : new Error(String(error));
          const causeMessage = describeCause(failure);
          const constraintViolation =
            causeMessage?.toLowerCase().includes("constraint") ?? false;
          logger?.error?.("Failed to persist document entities", {
            error: failure.message,
            cause: causeMessage,
            entityCount: entityRows.length,
            chunkSize: chunk.length,
            chunkOffset: offset,
            documentId,
            jobId,
          });
          throw new StructuredPersistenceError(
            "Failed to persist document entities",
            {
              cause: failure,
              status: constraintViolation ? 400 : 500,
              code: "entity_persistence_failed",
            },
          );
        }
      }
    }

    const [insightRecord] = await client
      .select({
        insightMetadata: documentInsights.insightMetadata,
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

    await client
      .update(documentInsights)
      .set({
        clinicalImplications,
        insightMetadata: mergeStructuredExtractionDateReview(
          insightRecord?.insightMetadata,
          dateReviewMetadata,
        ),
        updatedAt: now,
      })
      .where(
        and(
          eq(documentInsights.jobId, jobId),
          eq(documentInsights.documentId, documentId),
          eq(documentInsights.patientId, patientId),
        ),
      );

    await syncPatientProfileFromStructuredData({
      db: client,
      patientId,
      diagnoses: structured.entities.diagnoses,
      now,
    });

    if (shouldPersistDocumentDate) {
      await client
        .update(documents)
        .set({
          documentDate: extractedDocumentDate,
          documentDateSource: extractedDocumentDateSource,
          documentDateConfidence: extractedDocumentDateConfidence,
          documentDateNote: extractedDocumentDateNote,
          updatedAt: now,
        })
        .where(
          and(
            eq(documents.id, documentId),
            eq(documents.patientId, patientId),
            or(
              isNull(documents.documentDate),
              and(
                eq(documents.documentDateSource, "upload_date"),
                eq(documents.documentDateConfidence, "low"),
              ),
            ),
          ),
        );
    }
  };

  // Use non-transactional persistence (Cloudflare basic plan doesn't support transactions)
  const latestStillCurrent = await isLatestJobForDocument(
    db,
    documentId,
    jobId,
  );
  if (!latestStillCurrent) {
    logger?.info?.("Skipping structured persistence for stale job", {
      documentId,
      jobId,
    });
    return;
  }

  const snapshot = await captureExistingRows(db, documentId);
  try {
    await persistRows(db);
  } catch (error) {
    logger?.error?.("Structured persistence failed; restoring previous state", {
      documentId,
      jobId,
      error: error instanceof Error ? error.message : String(error),
    });
    await restoreExistingRows(db, documentId, snapshot, logger);
    throw error;
  }

  logger?.info?.("Structured data persisted", {
    documentId,
    timelineEvents: structured.timelineEvents.length,
    labResults: structuredLabResults.length,
    entities: entityRows.length,
    hasClinicalImplications: Boolean(clinicalImplications),
    documentDatePersisted: shouldPersistDocumentDate,
    authoritativeDocumentDate,
  });
}

async function syncPatientProfileFromStructuredData({
  db,
  patientId,
  diagnoses,
  now,
}: {
  db: Pick<PolarisDb, "insert" | "select" | "update">;
  patientId: string;
  diagnoses: string[];
  now: Date;
}) {
  const primaryDiagnosis = selectPrimaryOncologyDiagnosis(diagnoses);
  if (!primaryDiagnosis) {
    return;
  }

  const [existing] = await db
    .select({
      primaryDiagnosis: patientProfiles.primaryDiagnosis,
      diagnosisStage: patientProfiles.diagnosisStage,
    })
    .from(patientProfiles)
    .where(eq(patientProfiles.patientId, patientId))
    .limit(1);

  if (!existing) {
    await db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis,
      diagnosisStage: extractDiagnosisStage(primaryDiagnosis),
      createdAt: now,
      updatedAt: now,
    });
    return;
  }

  const updates: Partial<typeof patientProfiles.$inferInsert> = {};

  if (!existing.primaryDiagnosis) {
    updates.primaryDiagnosis = primaryDiagnosis;
  }

  if (!existing.diagnosisStage) {
    const stageFromExisting = existing.primaryDiagnosis
      ? extractDiagnosisStage(existing.primaryDiagnosis)
      : null;
    updates.diagnosisStage =
      stageFromExisting ?? extractDiagnosisStage(primaryDiagnosis);
  }

  if (Object.keys(updates).length === 0) {
    return;
  }

  await db
    .update(patientProfiles)
    .set({
      ...updates,
      updatedAt: now,
    })
    .where(eq(patientProfiles.patientId, patientId));
}

function extractDiagnosisStage(value: string) {
  const normalized = value.trim();
  if (!normalized) return null;

  const match = normalized.match(
    /\b(?:stage|stg\.?)\s*([0-4]|iv|iii|ii|i)\s*([a-c])?\b/i,
  );
  if (!match) return null;

  const rawStage = (match[1] ?? "").toUpperCase();
  const suffix = (match[2] ?? "").toUpperCase();
  const stage = rawStage.match(/^[0-4]$/)
    ? mapStageNumberToRoman(rawStage)
    : rawStage;

  if (!stage) return null;
  return `${stage}${suffix}`.slice(0, 190);
}

function mapStageNumberToRoman(value: string) {
  switch (value) {
    case "0":
      return "0";
    case "1":
      return "I";
    case "2":
      return "II";
    case "3":
      return "III";
    case "4":
      return "IV";
    default:
      return "";
  }
}

function describeCause(error: Error): string | undefined {
  if (error.cause instanceof Error) {
    return error.cause.message;
  }
  if (typeof error.cause === "string") {
    return error.cause;
  }
  return undefined;
}

function normalizeClinicalImplications(
  value: string | null | undefined,
): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const normalized = value.trim();
  if (!normalized) {
    return null;
  }
  return normalized.slice(0, 10_000);
}

function buildDateReviewMetadata({
  lowConfidenceTimelineEvents,
  lowConfidenceLabResults,
  omittedLabResultsMissingDate,
  omittedTimelineEventsMissingDate,
}: Omit<DateReviewMetadata, "required">): DateReviewMetadata {
  const normalizedLowConfidenceTimelineEvents = normalizeCount(
    lowConfidenceTimelineEvents,
  );
  const normalizedLowConfidenceLabResults = normalizeCount(
    lowConfidenceLabResults,
  );
  const normalizedOmittedLabResultsMissingDate = normalizeCount(
    omittedLabResultsMissingDate,
  );
  const normalizedOmittedTimelineEventsMissingDate = normalizeCount(
    omittedTimelineEventsMissingDate,
  );

  return {
    required:
      normalizedLowConfidenceTimelineEvents > 0 ||
      normalizedLowConfidenceLabResults > 0 ||
      normalizedOmittedLabResultsMissingDate > 0 ||
      normalizedOmittedTimelineEventsMissingDate > 0,
    lowConfidenceTimelineEvents: normalizedLowConfidenceTimelineEvents,
    lowConfidenceLabResults: normalizedLowConfidenceLabResults,
    omittedLabResultsMissingDate: normalizedOmittedLabResultsMissingDate,
    omittedTimelineEventsMissingDate:
      normalizedOmittedTimelineEventsMissingDate,
  };
}

function mergeStructuredExtractionDateReview(
  existingMetadata: string | null | undefined,
  dateReview: DateReviewMetadata,
): string {
  const metadata: Record<string, unknown> =
    parseInsightMetadata(existingMetadata) ?? {};
  const structuredExtraction = metadata.structuredExtraction;

  return serializeInsightMetadata({
    ...metadata,
    structuredExtraction: {
      ...(isRecord(structuredExtraction) ? structuredExtraction : {}),
      dateReview,
    },
  });
}

function normalizeCount(value: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return Math.floor(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function isLatestJobForDocument(
  db: PolarisDb,
  documentId: string,
  jobId: string,
): Promise<boolean> {
  const latestJobId = await getLatestDocumentJobId(db, documentId);
  return !latestJobId || latestJobId === jobId;
}

async function getLatestDocumentJobId(
  db: PolarisDb,
  documentId: string,
): Promise<string | null> {
  const [latestJob] = await db
    .select({
      id: documentProcessingJobs.id,
    })
    .from(documentProcessingJobs)
    .where(eq(documentProcessingJobs.documentId, documentId))
    .orderBy(desc(documentProcessingJobs.queuedAt), desc(sql`rowid`))
    .limit(1);
  return latestJob?.id ?? null;
}

type ExistingStructuredSnapshot = {
  timeline: (typeof timelineEvents.$inferSelect)[];
  biomarkers: (typeof biomarkerResults.$inferSelect)[];
  entities: (typeof documentEntities.$inferSelect)[];
};

async function captureExistingRows(
  db: PolarisDb,
  documentId: string,
): Promise<ExistingStructuredSnapshot> {
  const [timeline, biomarkers, entities] = await Promise.all([
    db.query.timelineEvents.findMany({
      where: eq(timelineEvents.documentId, documentId),
    }),
    db.query.biomarkerResults.findMany({
      where: eq(biomarkerResults.documentId, documentId),
    }),
    db.query.documentEntities.findMany({
      where: eq(documentEntities.documentId, documentId),
    }),
  ]);
  return { timeline, biomarkers, entities };
}

async function restoreExistingRows(
  db: PolarisDb,
  documentId: string,
  snapshot: ExistingStructuredSnapshot,
  logger?: PersistLogger,
) {
  await db
    .delete(timelineEvents)
    .where(eq(timelineEvents.documentId, documentId));
  await db
    .delete(biomarkerResults)
    .where(eq(biomarkerResults.documentId, documentId));
  await db
    .delete(documentEntities)
    .where(eq(documentEntities.documentId, documentId));

  if (snapshot.timeline.length > 0) {
    for (
      let offset = 0;
      offset < snapshot.timeline.length;
      offset += TIMELINE_EVENT_BATCH_SIZE
    ) {
      const chunk = snapshot.timeline.slice(
        offset,
        offset + TIMELINE_EVENT_BATCH_SIZE,
      );
      await db.insert(timelineEvents).values(chunk);
    }
  }

  if (snapshot.biomarkers.length > 0) {
    const BATCH_SIZE = 2;
    for (
      let offset = 0;
      offset < snapshot.biomarkers.length;
      offset += BATCH_SIZE
    ) {
      const chunk = snapshot.biomarkers.slice(offset, offset + BATCH_SIZE);
      await db.insert(biomarkerResults).values(chunk);
    }
  }

  if (snapshot.entities.length > 0) {
    const BATCH_SIZE = 8;
    for (
      let offset = 0;
      offset < snapshot.entities.length;
      offset += BATCH_SIZE
    ) {
      const chunk = snapshot.entities.slice(offset, offset + BATCH_SIZE);
      await db.insert(documentEntities).values(chunk);
    }
  }

  logger?.info?.("Restored previous structured rows after failed persistence", {
    documentId,
    timelineRestored: snapshot.timeline.length,
    biomarkersRestored: snapshot.biomarkers.length,
    entitiesRestored: snapshot.entities.length,
  });
}
