import { and, desc, eq, isNull, ne } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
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
import type { StructuredExtractionResult } from "~/lib/documents/structured-extraction";

type PolarisDb = DrizzleD1Database<typeof schema>;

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

export async function persistStructuredData({
  db,
  documentId,
  patientId,
  jobId,
  structured,
  logger,
}: PersistStructuredDataOptions) {
  const [latestJob] = await db
    .select({
      id: documentProcessingJobs.id,
      queuedAt: documentProcessingJobs.queuedAt,
    })
    .from(documentProcessingJobs)
    .where(eq(documentProcessingJobs.documentId, documentId))
    .orderBy(desc(documentProcessingJobs.queuedAt))
    .limit(1);

  if (latestJob?.id && latestJob.id !== jobId) {
    logger?.info?.("Skipping structured persistence for stale job", {
      documentId,
      jobId,
      latestJobId: latestJob.id,
    });
    return;
  }

  const [documentRecord] = await db
    .select({
      documentDate: documents.documentDate,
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
  const shouldBackfillDocumentDate =
    currentDocumentDate === null && extractedDocumentDate.length > 0;
  const authoritativeDocumentDate =
    currentDocumentDate ??
    (shouldBackfillDocumentDate ? extractedDocumentDate : null);

  const timelineRows =
    structured.timelineEvents.length > 0
      ? structured.timelineEvents.map((event) => ({
          id: crypto.randomUUID(),
          patientId,
          documentId,
          sourceJobId: jobId,
          eventType: event.eventType,
          eventDate: authoritativeDocumentDate ?? event.eventDate,
          title: event.title,
          description: event.description ?? "",
          metadata,
          createdAt: now,
          updatedAt: now,
        }))
      : [];

  const biomarkerRows =
    structured.biomarkers.length > 0
      ? structured.biomarkers.map((biomarker) => {
          if (biomarker.type === "qualitative") {
            // Qualitative biomarkers - no unit conversion
            const value = biomarker.value.toLowerCase();
            const negativePhrase =
              /(not\s+detected|no\s+mutation|negative\b|wild[-\s]?type|absent)/i;
            const positiveSignal =
              /(positive|detected|mutation|mutated|amplified|fusion|overexpress)/i;
            const isFlagged =
              !negativePhrase.test(value) && positiveSignal.test(value);

            return {
              id: crypto.randomUUID(),
              patientId,
              documentId,
              sourceJobId: jobId,
              biomarker: biomarker.name,
              resultType: "qualitative" as const,
              value: null,
              stringValue: biomarker.value,
              unit: "",
              referenceMin: null,
              referenceMax: null,
              isFlagged,
              observedAt: authoritativeDocumentDate ?? biomarker.observedAt,
              createdAt: now,
              updatedAt: now,
            };
          }

          // Numeric biomarkers - apply unit standardization
          const extractedMin = biomarker.referenceMin;
          const extractedMax = biomarker.referenceMax;
          const extractedUnit = biomarker.unit ?? "";

          // Standardize the value and unit
          const standardized = standardizeBiomarker(
            biomarker.name,
            biomarker.value,
            extractedUnit,
            extractedMin ?? null,
            extractedMax ?? null,
          );

          // Check if value is outside either reference bound
          const isFlagged =
            (standardized.referenceMin != null &&
              standardized.value < standardized.referenceMin) ||
            (standardized.referenceMax != null &&
              standardized.value > standardized.referenceMax);

          return {
            id: crypto.randomUUID(),
            patientId,
            documentId,
            sourceJobId: jobId,
            biomarker: biomarker.name,
            resultType: "numeric" as const,
            value: standardized.value,
            stringValue: null,
            unit: standardized.unit,
            referenceMin: standardized.referenceMin,
            referenceMax: standardized.referenceMax,
            isFlagged,
            observedAt: authoritativeDocumentDate ?? biomarker.observedAt,
            createdAt: now,
            updatedAt: now,
          };
        })
      : [];

  const entityRows = [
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
  ].map((entity) => ({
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

  // -----------------------------------------------------------------------
  // Cross-document dedup: remove biomarkers and timeline events that
  // already exist from other documents for this patient.
  // -----------------------------------------------------------------------
  const [existingBioSigs, existingTimelineSigs] = await Promise.all([
    db
      .select({
        biomarker: biomarkerResults.biomarker,
        observedAt: biomarkerResults.observedAt,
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

  const existingBioKeys = new Set(
    existingBioSigs.map((b) => `${b.biomarker.toUpperCase()}::${b.observedAt}`),
  );
  const existingTimelineKeys = new Set(
    existingTimelineSigs.map(
      (t) => `${t.eventType}::${t.eventDate}::${t.title.toUpperCase()}`,
    ),
  );

  const dedupedBiomarkerRows = biomarkerRows.filter(
    (row) =>
      !existingBioKeys.has(`${row.biomarker.toUpperCase()}::${row.observedAt}`),
  );
  const dedupedTimelineRows = timelineRows.filter(
    (row) =>
      !existingTimelineKeys.has(
        `${row.eventType}::${row.eventDate}::${row.title.toUpperCase()}`,
      ),
  );

  if (
    dedupedBiomarkerRows.length < biomarkerRows.length ||
    dedupedTimelineRows.length < timelineRows.length
  ) {
    logger?.info?.("Cross-document dedup filtered existing rows", {
      documentId,
      biomarkersOriginal: biomarkerRows.length,
      biomarkersAfterDedup: dedupedBiomarkerRows.length,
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
      await client.insert(timelineEvents).values(dedupedTimelineRows);
    }

    await client
      .delete(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    if (dedupedBiomarkerRows.length > 0) {
      const BATCH_SIZE = 2;
      for (
        let offset = 0;
        offset < dedupedBiomarkerRows.length;
        offset += BATCH_SIZE
      ) {
        const chunk = dedupedBiomarkerRows.slice(offset, offset + BATCH_SIZE);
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
            biomarkerCount: dedupedBiomarkerRows.length,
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

    await client
      .update(documentInsights)
      .set({
        clinicalImplications,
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

    if (shouldBackfillDocumentDate) {
      await client
        .update(documents)
        .set({
          documentDate: extractedDocumentDate,
          updatedAt: now,
        })
        .where(
          and(
            eq(documents.id, documentId),
            eq(documents.patientId, patientId),
            isNull(documents.documentDate),
          ),
        );
    }
  };

  const runWithTransaction = async () => {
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
    await db.transaction(async (tx) => {
      await persistRows(tx);
    });
  };

  try {
    await runWithTransaction();
  } catch (error) {
    if (isTransactionUnsupportedError(error)) {
      logger?.info?.(
        "Falling back to non-transactional structured persistence",
        {
          documentId,
          jobId,
        },
      );
      const latestStillCurrent = await isLatestJobForDocument(
        db,
        documentId,
        jobId,
      );
      if (!latestStillCurrent) {
        logger?.info?.("Skipping non-transactional persistence for stale job", {
          documentId,
          jobId,
        });
        return;
      }
      const snapshot = await captureExistingRows(db, documentId);
      try {
        await persistRows(db);
      } catch (fallbackError) {
        logger?.error?.(
          "Structured persistence failed without transaction; restoring previous state",
          {
            documentId,
            jobId,
            error:
              fallbackError instanceof Error
                ? fallbackError.message
                : String(fallbackError),
          },
        );
        await restoreExistingRows(db, documentId, snapshot, logger);
        throw fallbackError;
      }
    } else {
      throw error;
    }
  }

  logger?.info?.("Structured data persisted", {
    documentId,
    timelineEvents: structured.timelineEvents.length,
    biomarkers: structured.biomarkers.length,
    entities: entityRows.length,
    hasClinicalImplications: Boolean(clinicalImplications),
    documentDatePersisted: shouldBackfillDocumentDate,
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
  const primaryDiagnosis = selectFirstNonEmpty(diagnoses);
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

function selectFirstNonEmpty(values: string[]) {
  for (const value of values) {
    if (typeof value !== "string") continue;
    const trimmed = value.trim();
    if (!trimmed) continue;
    return trimmed.slice(0, 190);
  }
  return null;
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

function isTransactionUnsupportedError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const message = error.message.toLowerCase();
  const cause = describeCause(error)?.toLowerCase() ?? "";
  if (message.includes("failed query: begin")) {
    return true;
  }
  if (cause.includes("state.storage.transaction")) {
    return true;
  }
  return false;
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

async function isLatestJobForDocument(
  db: PolarisDb,
  documentId: string,
  jobId: string,
): Promise<boolean> {
  const [latestJob] = await db
    .select({
      id: documentProcessingJobs.id,
      queuedAt: documentProcessingJobs.queuedAt,
    })
    .from(documentProcessingJobs)
    .where(eq(documentProcessingJobs.documentId, documentId))
    .orderBy(desc(documentProcessingJobs.queuedAt))
    .limit(1);
  return !latestJob?.id || latestJob.id === jobId;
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
    await db.insert(timelineEvents).values(snapshot.timeline);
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
