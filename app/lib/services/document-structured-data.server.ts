import { and, desc, eq, isNull, or, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import {
  assessLabResult,
  classifyLabResult,
  isEligibleLabResult,
  isOutsideRangeAssessment,
} from "~/lib/clinical/lab-results";
import { standardizeBiomarker } from "~/lib/clinical/unit-conversion";
import { fenceDatabaseWrites } from "~/lib/database/fenced-writes";
import type * as schema from "~/lib/database/schema";
import {
  biomarkerResults,
  documentEntities,
  documentInsights,
  documentProcessingJobs,
  documents,
  timelineEvents,
} from "~/lib/database/schema";
import {
  parseInsightMetadata,
  serializeInsightMetadata,
} from "~/lib/documents/metadata-contracts";
import type { StructuredExtractionResult } from "~/lib/documents/structured-extraction";

type PolarisDb = DrizzleD1Database<typeof schema>;
const TIMELINE_EVENT_BATCH_SIZE = 4;
// Include the ownership predicate in each row when budgeting D1 parameters.
const BIOMARKER_RESULT_BATCH_SIZE = 3;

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
  preserveTimeline?: boolean;
  preserveLabResults?: boolean;
  retainLabIds?: string[];
  retainEventIds?: string[];
  replaceEventIds?: string[];
  replaceLabIds?: string[];
  reviewerAuthority?: string;
  expectedAttempt?: number;
  expectedDocumentRevision?: number;
  expectedTraceId?: string | null;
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
  preserveTimeline = false,
  preserveLabResults = false,
  retainLabIds,
  retainEventIds,
  replaceEventIds,
  replaceLabIds,
  reviewerAuthority,
  expectedAttempt,
  expectedDocumentRevision,
  expectedTraceId,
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
      statusVersion: documents.statusVersion,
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

  const owner = await db.query.documentProcessingJobs.findFirst({
    where: eq(documentProcessingJobs.id, jobId),
  });
  if (!owner) return;
  // Ownership is checked inside every write, including compensation. A stale
  // attempt must never delete or restore rows belonging to a successor.
  db = fenceDatabaseWrites(
    db,
    sql`EXISTS (
    SELECT 1 FROM documents d JOIN document_processing_jobs j ON j.document_id = d.id
    WHERE d.id = ${documentId} AND d.patient_id = ${patientId}
      AND d.status <> 'archived' AND d.status_version = ${expectedDocumentRevision ?? documentRecord.statusVersion}
      ${expectedAttempt === undefined ? sql`` : sql`AND j.status = 'processing'`}
      AND j.id = ${jobId} AND j.attempts = ${expectedAttempt ?? owner.attempts}
      AND j.trace_id IS ${expectedTraceId === undefined ? owner.traceId : expectedTraceId}
      AND j.id = (SELECT newest.id FROM document_processing_jobs newest
        WHERE newest.document_id = d.id ORDER BY newest.queued_at DESC, newest.rowid DESC LIMIT 1)
  )`,
  );

  const now = new Date();
  const metadata = JSON.stringify({
    source: reviewerAuthority ? "manual_review" : "structured_extraction",
    reviewerAuthority,
  });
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
  const explicitCorrection = Boolean(
    reviewerAuthority &&
      extractedDocumentDateSource === "manual" &&
      extractedDocumentDateIsAuthoritative,
  );
  const shouldPersistDocumentDate =
    extractedDocumentDate.length > 0 &&
    (explicitCorrection ||
      currentDocumentDate === null ||
      (currentDocumentDateIsLowConfidenceUploadFallback &&
        extractedDocumentDateIsAuthoritative));
  const authoritativeDocumentDate = reviewerAuthority
    ? null
    : currentDocumentDateIsAuthoritative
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
              abnormalFlag: labResult.abnormalFlag,
              relevanceReasons: labResult.relevanceReasons ?? [],
            });
            if (!reviewerAuthority && !isEligibleLabResult(classification)) {
              return null;
            }

            if (labResult.type === "qualitative") {
              const useDocumentDate =
                authoritativeDocumentDate &&
                shouldApplyDocumentDateToRow(
                  labResult.observedAtSource,
                  labResult.observedAtConfidence,
                );
              const isFlagged =
                classification.relevanceReasons.includes("outside_range");

              return {
                id: crypto.randomUUID(),
                patientId,
                documentId,
                sourceJobId: jobId,
                reviewerAuthority,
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

            const isFlagged = isOutsideRangeAssessment(
              assessLabResult({
                resultType: "numeric",
                value: standardized.value,
                referenceMin: standardized.referenceMin,
                referenceMax: standardized.referenceMax,
                isFlagged: labResult.abnormalFlag,
              }),
            );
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
              reviewerAuthority,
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

  // Source occurrences are evidence and must never be discarded because a
  // different document reports a similar name/date. Reconciliation (including
  // conflicts and supersession) belongs in the derived patient-state layer.
  const dedupedLabResultRows = labResultRows;
  const dedupedTimelineRows = timelineRows;

  const snapshot = await captureExistingRows(db, documentId);
  const labRetention = retainLabIds && new Set(retainLabIds);
  const eventRetention = retainEventIds && new Set(retainEventIds);
  const retainedLabs = snapshot.biomarkers.filter(
    (row) =>
      row.patientId === patientId &&
      (labRetention?.has(row.id) ?? preserveLabResults),
  );
  const retainedEvents = snapshot.timeline.filter(
    (row) =>
      row.patientId === patientId &&
      (eventRetention?.has(row.id) ?? preserveTimeline),
  );
  if (
    (retainLabIds && retainedLabs.length !== retainLabIds.length) ||
    (retainEventIds && retainedEvents.length !== retainEventIds.length)
  )
    throw new StructuredPersistenceError("The reviewed record has changed", {
      status: 409,
      code: "review_source_changed",
    });
  const dateReviewMetadata = buildDateReviewMetadata({
    lowConfidenceTimelineEvents: [
      ...retainedEvents,
      ...dedupedTimelineRows,
    ].filter((row) => row.eventDateConfidence === "low").length,
    lowConfidenceLabResults: [...retainedLabs, ...dedupedLabResultRows].filter(
      (row) => row.observedAtConfidence === "low",
    ).length,
    omittedLabResultsMissingDate:
      structured.dateReview?.omittedLabResultsMissingDate ?? 0,
    omittedTimelineEventsMissingDate:
      structured.dateReview?.omittedTimelineEventsMissingDate ?? 0,
  });

  const persistRows = async (
    client: Pick<PolarisDb, "delete" | "insert" | "select" | "update">,
  ) => {
    if (!preserveTimeline)
      await client
        .delete(timelineEvents)
        .where(
          and(
            eq(timelineEvents.documentId, documentId),
            eq(timelineEvents.patientId, patientId),
            replaceEventIds
              ? or(
                  eq(timelineEvents.sourceJobId, jobId),
                  sql`${timelineEvents.id} IN (SELECT value FROM json_each(${JSON.stringify(replaceEventIds)}))`,
                )
              : undefined,
          ),
        );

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

    if (!preserveLabResults)
      await client
        .delete(biomarkerResults)
        .where(
          and(
            eq(biomarkerResults.documentId, documentId),
            eq(biomarkerResults.patientId, patientId),
            replaceLabIds
              ? or(
                  eq(biomarkerResults.sourceJobId, jobId),
                  sql`${biomarkerResults.id} IN (SELECT value FROM json_each(${JSON.stringify(replaceLabIds)}))`,
                )
              : undefined,
          ),
        );

    if (dedupedLabResultRows.length > 0) {
      for (
        let offset = 0;
        offset < dedupedLabResultRows.length;
        offset += BIOMARKER_RESULT_BATCH_SIZE
      ) {
        const chunk = dedupedLabResultRows.slice(
          offset,
          offset + BIOMARKER_RESULT_BATCH_SIZE,
        );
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
      const BATCH_SIZE = 5;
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
          JSON.stringify({
            ...parseInsightMetadata(insightRecord?.insightMetadata),
            retainedTimelineSourceJobIds: [
              ...new Set(
                retainedEvents.map((row) => row.sourceJobId).filter(Boolean),
              ),
            ],
            retainedLabSourceJobIds: [
              ...new Set(
                retainedLabs.map((row) => row.sourceJobId).filter(Boolean),
              ),
            ],
            ...(reviewerAuthority ? { structuredReviewJobId: jobId } : {}),
          }),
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
            eq(
              documents.statusVersion,
              expectedDocumentRevision ?? documentRecord.statusVersion,
            ),
            explicitCorrection
              ? undefined
              : or(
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
    for (
      let offset = 0;
      offset < snapshot.biomarkers.length;
      offset += BIOMARKER_RESULT_BATCH_SIZE
    ) {
      const chunk = snapshot.biomarkers.slice(
        offset,
        offset + BIOMARKER_RESULT_BATCH_SIZE,
      );
      await db.insert(biomarkerResults).values(chunk);
    }
  }

  if (snapshot.entities.length > 0) {
    const BATCH_SIZE = 5;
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
